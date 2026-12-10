import MsoObject from "#pomidor/common/mso/MsoObject";

@MsoObject.Meta({
  collectionName: "msoTest.StockItem",
})
export class StockItem extends MsoObject {
  @MsoObject.Property({ init: "123456" })
  declare barcode: string;
  @MsoObject.Property({ init: "Test Item" })
  declare name: string;
  @MsoObject.Property({ init: "" })
  declare description: string;
  @MsoObject.Property({ client: "readonly" })
  declare readonlyProperty: string;
}
