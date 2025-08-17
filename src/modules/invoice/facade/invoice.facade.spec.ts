import { Sequelize } from "sequelize-typescript";
import { InvoiceModel } from "../repository/invoice.model";
import { InvoiceItemModel } from "../repository/invoiceItem.model";
import InvoiceFacadeFactory from "../factory/invoice.facade.factory";

describe("InvoiceFacade test", () => {
  let sequelize: Sequelize;

  beforeEach(async () => {
    sequelize = new Sequelize({
      dialect: "sqlite",
      storage: ":memory:",
      logging: false,
      sync: { force: true },
    });

    await sequelize.addModels([InvoiceModel, InvoiceItemModel]);
    await sequelize.sync();
  });

  afterEach(async () => {
    await sequelize.close();
  });

  it("should generate an invoice", async () => {
    const facade = InvoiceFacadeFactory.create();

    const input = {
      name: "John Doe",
      document: "12345678900",
      street: "Rua A",
      number: "123",
      complement: "Sala 1",
      city: "Cidade",
      state: "Estado",
      zipCode: "12345000",
      items: [
        { id: "i1", name: "Item 1", price: 50 },
        { id: "i2", name: "Item 2", price: 70 },
      ],
    };

    const output = await facade.generate(input);

    expect(output.id).toBeDefined();
    expect(output.name).toBe("John Doe");
    expect(output.document).toBe("12345678900");
    expect(output.items.length).toBe(2);
    expect(output.total).toBe(120);
  });

  it("should find an invoice", async () => {
    const facade = InvoiceFacadeFactory.create();

    const generated = await facade.generate({
      name: "Jane Doe",
      document: "11122233344",
      street: "Rua B",
      number: "10",
      complement: "Casa",
      city: "C1",
      state: "S1",
      zipCode: "99999000",
      items: [
        { id: "p1", name: "Prod 1", price: 200 },
        { id: "p2", name: "Prod 2", price: 300 },
      ],
    });

    const found = await facade.find({ id: generated.id });

    expect(found.id).toBe(generated.id);
    expect(found.name).toBe("Jane Doe");
    expect(found.address.street).toBe("Rua B");
    expect(found.items.length).toBe(2);
    expect(found.total).toBe(500);
    expect(found.createdAt).toBeInstanceOf(Date);
  });
});
