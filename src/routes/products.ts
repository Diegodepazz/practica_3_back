import { Router } from "express";
import { getDB } from "../mongo";
import { ObjectId } from "mongodb";
import { verifyToken } from "../middlewares/verifyToken";

const router = Router();

type Product = {
  _id?: ObjectId;
  name: string;
  description?: string;
  price: number;
  stock: number;
  createdAt: Date;
};

const productsCollection = () => getDB().collection<Product>("products");

router.get("/", async (_req, res) => {
  try {
    const products = await productsCollection().find({}).toArray();
    return res.status(200).json(products);
  } catch (err) {
    console.error(err); 
  }
});

router.post("/", verifyToken, async (req, res) => {
  try {
    const { name, description, price, stock } = req.body as {
      name?: string;
      description?: string;
      price?: number;
      stock?: number;
    };

    if (!name || price == null || stock == null) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (typeof price !== "number" || price <= 0) {
      return res.status(400).json({ message: "Price must be > 0" });
    }

    if (typeof stock !== "number" || stock < 0) {
      return res.status(400).json({ message: "Stock must be >= 0" });
    }

    const product: Product = {
      name,
      description,
      price,
      stock,
      createdAt: new Date()
    };

    const result = await productsCollection().insertOne(product);

    return res
      .status(201)
      .json({ ...product, _id: result.insertedId });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;