import Product from '../models/Product.js';
import Entrepreneur from '../models/Entrepreneur.js';
import Order from '../models/Order.js';
import { pushNotification } from '../utils/notify.js';

export async function placeOrder(req, res, next) {
  const reserved = [];
  try {
    const { items, shippingAddress, city, phone } = req.validated;

    const orderItems = [];
    let totalAmount = 0;

    for (const reqItem of items) {
      const updated = await Product.findOneAndUpdate(
        { _id: reqItem.productId, stock: { $gte: reqItem.quantity }, isActive: true },
        { $inc: { stock: -reqItem.quantity } },
        { new: true }
      ).populate('entrepreneur', 'businessName verificationStatus user');

      if (!updated) {
        // Compensate any stock decrements already performed in this loop
        await Promise.all(
          reserved.map((r) => Product.findByIdAndUpdate(r.productId, { $inc: { stock: r.quantity } }))
        );
        const target = await Product.findById(reqItem.productId).lean();
        return res.status(409).json({
          success: false,
          message: target
            ? `Insufficient stock for "${target.name}" (available: ${target.stock})`
            : 'Requested product is unavailable',
        });
      }

      if (!updated.entrepreneur || updated.entrepreneur.verificationStatus !== 'approved') {
        reserved.push({ productId: updated._id, quantity: reqItem.quantity });
        await Promise.all(
          reserved.map((r) => Product.findByIdAndUpdate(r.productId, { $inc: { stock: r.quantity } }))
        );
        return res.status(400).json({
          success: false,
          message: `Seller for "${updated.name}" is not approved`,
        });
      }

      reserved.push({ productId: updated._id, quantity: reqItem.quantity, entUser: updated.entrepreneur.user });
      orderItems.push({
        product: updated._id,
        entrepreneur: updated.entrepreneur._id,
        name: updated.name,
        price: updated.price,
        quantity: reqItem.quantity,
        imageUrl: updated.images?.[0] || '',
      });
      totalAmount += updated.price * reqItem.quantity;
    }

    const orderNumber = `HH-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const order = await Order.create({
      orderNumber,
      customer: req.user._id,
      items: orderItems,
      totalAmount,
      shippingAddress,
      city,
      phone,
      paymentMethod: 'COD',
      status: 'placed',
    });

    const uniqueArtisanUsers = [...new Set(reserved.map((r) => String(r.entUser)))];
    await Promise.all([
      ...uniqueArtisanUsers.map((uid) =>
        pushNotification({
          userId: uid,
          title: 'New Product Order Received',
          message: `Order ${orderNumber} placed by ${req.user.name} (COD).`,
          type: 'order',
          link: '/entrepreneur/requests',
        })
      ),
      pushNotification({
        userId: req.user._id,
        title: `Order ${orderNumber} Confirmed`,
        message: `Your Cash-on-Delivery order of Rs ${totalAmount.toLocaleString('en-IN')} has been placed.`,
        type: 'order',
        link: '/my-orders',
      }),
    ]);

    res.status(201).json({ success: true, order });
  } catch (err) {
    if (reserved.length) {
      await Promise.all(
        reserved.map((r) => Product.findByIdAndUpdate(r.productId, { $inc: { stock: r.quantity } }))
      );
    }
    next(err);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate('items.entrepreneur', 'businessName city')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
}

export async function getEntrepreneurOrders(req, res, next) {
  try {
    const ent = await Entrepreneur.findOne({ user: req.user._id }).lean();
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });

    const orders = await Order.find({ 'items.entrepreneur': ent._id })
      .populate('customer', 'name phone city')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, orders, entrepreneurId: ent._id });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const { status } = req.validated;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    const isCustomerOwner = String(order.customer) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    let isSeller = false;

    if (req.user.role === 'entrepreneur') {
      const ent = await Entrepreneur.findOne({ user: req.user._id }).lean();
      if (ent) {
        isSeller = order.items.some((it) => String(it.entrepreneur) === String(ent._id));
      }
    }

    if (!isCustomerOwner && !isSeller && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this order' });
    }

    if (req.user.role === 'customer') {
      if (status !== 'cancelled' || order.status !== 'placed') {
        return res.status(400).json({
          success: false,
          message: 'Customers can only cancel orders while in placed status',
        });
      }
    }

    const prevStatus = order.status;
    if (prevStatus === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cancelled order cannot be updated' });
    }

    order.status = status;
    await order.save();

    if (status === 'cancelled') {
      await Promise.all(
        order.items.map((it) =>
          Product.findByIdAndUpdate(it.product, { $inc: { stock: it.quantity } })
        )
      );
    } else if (status === 'delivered' && prevStatus !== 'delivered') {
      const earningsByEnt = new Map();
      for (const it of order.items) {
        const key = String(it.entrepreneur);
        earningsByEnt.set(key, (earningsByEnt.get(key) || 0) + it.price * it.quantity);
      }
      await Promise.all(
        Array.from(earningsByEnt.entries()).map(([entId, amt]) =>
          Entrepreneur.findByIdAndUpdate(entId, { $inc: { totalEarnings: amt } })
        )
      );
    }

    await pushNotification({
      userId: order.customer,
      title: `Order ${order.orderNumber} ${status}`,
      message: `Your HunarHub order ${order.orderNumber} is now ${status}.`,
      type: 'order',
      link: '/my-orders',
    });

    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
}
