import express, { Request, Response } from "express";
import { Sequelize } from "sequelize-typescript";
import { ClientModel } from "../modules/client-adm/repository/client.model";
import { ProductModel as AdmProductModel } from "../modules/product-adm/repository/product.model";
import TransactionModel from "../modules/payment/repository/transaction.model";
import { InvoiceModel } from "../modules/invoice/repository/invoice.model";
import { InvoiceItemModel } from "../modules/invoice/repository/invoiceItem.model";
import ProductAdmFacadeFactory from "../modules/product-adm/factory/facade.factory";
import ClientAdmFacadeFactory from "../modules/client-adm/factory/client-adm.facade.factory";
import PaymentFacadeFactory from "../modules/payment/factory/payment.facade.factory";
import InvoiceFacadeFactory from "../modules/invoice/factory/invoice.facade.factory";
import Address from "../modules/@shared/domain/value-object/address";

// Singleton Sequelize for app lifecycle
let sequelize: Sequelize | null = null;

export async function setupDatabase(): Promise<Sequelize> {
  if (sequelize) return sequelize;
  sequelize = new Sequelize({
    dialect: "sqlite",
    storage: ":memory:",
    logging: false,
    sync: { force: true },
  });
  await sequelize.addModels([
    ClientModel,
    AdmProductModel,
    TransactionModel,
    InvoiceModel,
    InvoiceItemModel,
  ]);
  await sequelize.sync();
  return sequelize;
}

export function getSequelize(): Sequelize | null {
  return sequelize;
}

export function createApp() {
  const app = express();
  app.use(express.json());

  // health
  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({ ok: true });
  });

  // POST /products
  app.post("/products", async (req: Request, res: Response) => {
    try {
      const facade = ProductAdmFacadeFactory.create();
      const { id, name, description, purchasePrice, stock } = req.body || {};
      if (!name || !description || purchasePrice == null || stock == null) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      await facade.addProduct({ id, name, description, purchasePrice, stock });
      return res.status(201).json({ id, name, description, purchasePrice, stock });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || "Internal error" });
    }
  });

  // POST /clients
  app.post("/clients", async (req: Request, res: Response) => {
    try {
      const facade = ClientAdmFacadeFactory.create();
      const {
        id,
        name,
        email,
        document,
        street,
        number,
        complement,
        city,
        state,
        zipCode,
      } = req.body || {};
      if (!name || !email || !document || !street || !number || !city || !state || !zipCode) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const address = new Address(street, number, complement || "", city, state, zipCode);
      await facade.add({ id, name, email, document, address });
      return res.status(201).json({ id, name, email, document, address: {
        street, number, complement: complement || "", city, state, zipCode
      }});
    } catch (err: any) {
      return res.status(500).json({ error: err.message || "Internal error" });
    }
  });

  // POST /checkout/
  app.post("/checkout/", async (req: Request, res: Response) => {
    try {
      const payment = PaymentFacadeFactory.create();
      const invoiceFacade = InvoiceFacadeFactory.create();

      const {
        name,
        document,
        street,
        number,
        complement,
        city,
        state,
        zipCode,
        items,
      } = req.body || {};

      if (!name || !document || !street || !number || !city || !state || !zipCode) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Items are required" });
      }

      const total = items.reduce((sum: number, i: any) => sum + Number(i.price || 0), 0);
      const paymentResult = await payment.process({ orderId: "temp-order", amount: total });

      // Always generate an invoice for traceability
      const inv = await invoiceFacade.generate({
        name,
        document,
        street,
        number,
        complement: complement || "",
        city,
        state,
        zipCode,
        items: items.map((i: any) => ({ id: i.id, name: i.name, price: i.price })),
      });

      return res.status(200).json({
        status: paymentResult.status,
        total,
        invoiceId: inv.id,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || "Internal error" });
    }
  });

  // GET /invoice/:id
  app.get("/invoice/:id", async (req: Request, res: Response) => {
    try {
      const invoiceFacade = InvoiceFacadeFactory.create();
      const id = req.params.id;
      const output = await invoiceFacade.find({ id });
      return res.status(200).json(output);
    } catch (err: any) {
      const msg = err.message || "Internal error";
      if (msg.includes("not found")) {
        return res.status(404).json({ error: msg });
      }
      return res.status(500).json({ error: msg });
    }
  });

  return app;
}

// Helper to create app with DB initialized
export async function createAndSetupApp() {
  await setupDatabase();
  return createApp();
}
