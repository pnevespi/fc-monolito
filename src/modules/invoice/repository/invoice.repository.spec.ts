import { Sequelize } from "sequelize-typescript";
import Address from "../../@shared/domain/value-object/address";
import Id from "../../@shared/domain/value-object/id.value-object";
import Invoice from "../domain/invoice.entity";
import InvoiceItem from "../domain/invoice-item.entity";
import { InvoiceItemModel } from "./invoiceItem.model";
import { InvoiceModel } from "./invoice.model";
import InvoiceRepository from "./invoice.repository";

describe("InvoiceRepository test", () => {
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

  it("should generate and find an invoice", async () => {
    const repository = new InvoiceRepository();

    const address = new Address(
      "Rua A",
      "123",
      "Sala 1",
      "Cidade",
      "Estado",
      "12345000"
    );

    const items = [
      new InvoiceItem({ id: new Id("i1"), name: "Item 1", price: 100 }),
      new InvoiceItem({ id: new Id("i2"), name: "Item 2", price: 250 }),
    ];

    const invoice = new Invoice({
      id: new Id("inv-1"),
      name: "John Doe",
      document: "99999999999",
      address,
      items,
    });

    await repository.generate(invoice);

    const found = await repository.find("inv-1");

    expect(found.id.id).toBe("inv-1");
    expect(found.name).toBe("John Doe");
    expect(found.document).toBe("99999999999");
    expect(found.address.street).toBe("Rua A");
    expect(found.items.length).toBe(2);
    expect(found.items[0].name).toBe("Item 1");
    expect(found.total).toBe(350);
    expect(found.createdAt).toBeInstanceOf(Date);
    expect(found.updatedAt).toBeInstanceOf(Date);
  });
});
