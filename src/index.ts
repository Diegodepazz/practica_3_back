import { connectToMongoDB } from "./mongo";
import express, { Request, Response, NextFunction }from "express";
import rutasAuth from "./routes/auth";
import rutasProductos from "./routes/products";
import rutasCarrito from "./routes/carts";
import dotenv from "dotenv";

dotenv.config();

connectToMongoDB();

const app = express();

app.use(express.json());

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    return res.status(400).send("Invalid JSON body");
})

app.use("/api/auth", rutasAuth);
app.use("/api/products", rutasProductos);
app.use("/api/cart", rutasCarrito);

app.use((_req, res) => {
  res.status(404).json({ message: "Not found" });
});

app.listen(3000, () => console.log("El API comenzó en el puerto 3000"));