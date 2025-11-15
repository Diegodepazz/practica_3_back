import { Router } from "express";
import { getDB } from "../mongo";
import { ObjectId } from "mongodb";
import { verifyToken, AuthRequest } from "../middlewares/verifyToken";
import jwt from "jsonwebtoken";

const router = Router();

type CartItem = {
  productId: string;
  quantity: number;
};

type Cart = {
  _id?: ObjectId;     
  userId: string;
  items: CartItem[];
};

type Product = {
  _id: ObjectId;
  stock: number;
};

const cartsCollection = () => getDB().collection<Cart>("carts");
const productsCollection = () => getDB().collection<Product>("products");

router.put("/add", verifyToken, async (req: AuthRequest, res) => {
  try {
    const { productId, quantity } = req.body as {
      productId?: string;
      quantity?: number;
    };

    if (!productId || quantity == null) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (!ObjectId.isValid(productId)) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (typeof quantity !== "number" || quantity <= 0) {
      return res.status(400).json({ message: "Quantity must be > 0" });
    }

    const payload = req.user as jwt.JwtPayload;
    const userId = payload.id as string;

    const product = await productsCollection().findOne({
      _id: new ObjectId(productId),
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const carts = cartsCollection();

    let cart = (await carts.findOne({ userId })) as Cart | null;

    const currentQty =
      cart?.items.find((i) => i.productId === productId)?.quantity ?? 0;

    if (product.stock < currentQty + quantity) {
      return res.status(400).json({ message: "Insufficient stock" });
    }

    if (!cart) {
      const newCart: Cart = {
        userId,
        items: [{ productId, quantity }],
      };

      const result = await carts.insertOne(newCart);
      newCart._id = result.insertedId;

      cart = newCart;
    } else {
      const items = [...cart.items];
      const index = items.findIndex((i) => i.productId === productId);

      if (index >= 0) {
        items[index].quantity += quantity;
      } else {
        items.push({ productId, quantity });
      }

      await carts.updateOne(
        { _id: cart._id },
        { $set: { items } }
      );

      cart.items = items;
    }

    return res.status(200).json(cart);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/", verifyToken, async (req: AuthRequest, res) => {
  try {
    const payload = req.user as jwt.JwtPayload;
    const userId = payload.id as string;

    const cart = (await cartsCollection().findOne({ userId })) as Cart | null;

    return res.status(200).json(cart || { userId, items: [] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
