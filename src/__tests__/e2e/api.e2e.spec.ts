import request from "supertest";
import { createAndSetupApp, getSequelize } from "../../api/app";
import { Sequelize } from "sequelize-typescript";

describe("API E2E", () => {
  let app: any;
  let sequelize: Sequelize | null;

  beforeAll(async () => {
    app = await createAndSetupApp();
    sequelize = getSequelize();
  });

  afterAll(async () => {
    if (sequelize) {
      await sequelize.close();
    }
  });

  it("should create a product", async () => {
    const res = await request(app)
      .post("/products")
      .send({
        id: "p1",
        name: "Product 1",
        description: "Desc",
        purchasePrice: 100,
        stock: 10,
      })
      .expect(201);

    expect(res.body).toMatchObject({ id: "p1", name: "Product 1" });
  });

  it("should create a client", async () => {
    const res = await request(app)
      .post("/clients")
      .send({
        id: "c1",
        name: "Client 1",
        email: "c1@example.com",
        document: "00011122233",
        street: "Street",
        number: "123",
        complement: "",
        city: "City",
        state: "ST",
        zipCode: "12345000",
      })
      .expect(201);

    expect(res.body.name).toBe("Client 1");
    expect(res.body.address.street).toBe("Street");
  });

  it("should checkout and generate invoice and then fetch it", async () => {
    const checkoutRes = await request(app)
      .post("/checkout/")
      .send({
        name: "Buyer",
        document: "99988877766",
        street: "Av A",
        number: "10",
        complement: "",
        city: "C",
        state: "S",
        zipCode: "99999000",
        items: [
          { id: "i1", name: "Item 1", price: 50 },
          { id: "i2", name: "Item 2", price: 70 },
        ],
      })
      .expect(200);

    expect(checkoutRes.body.total).toBe(120);
    expect(checkoutRes.body.status).toBeDefined();
    expect(checkoutRes.body.invoiceId).toBeDefined();

    const invId = checkoutRes.body.invoiceId;

    const getInv = await request(app).get(`/invoice/${invId}`).expect(200);

    expect(getInv.body.id).toBe(invId);
    expect(getInv.body.name).toBe("Buyer");
    expect(getInv.body.items.length).toBe(2);
    expect(getInv.body.total).toBe(120);
  });
});
