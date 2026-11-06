import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

type Item = {
  nameSnapshot: string;
  unitSnapshot: string | null;
  quantity: number;
  deliveredQuantity: number;
};

type Props = {
  companyName: string;
  companyLogo?: string | null;
  note: {
    number: string;
    status: string;
    issuedAt: string;
    carrierName: string | null;
    notes: string | null;
    operationName: string;
    clientName: string | null;
    clientAddress: string | null;
    clientCity: string | null;
    location: string | null;
    startsAt: string | null;
    responsibleName: string | null;
    deliveredAt: string | null;
  };
  items: Item[];
};

const styles = StyleSheet.create({
  page: { padding: 38, fontSize: 9, color: "#0f172a" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  brand: { fontSize: 15, fontWeight: 700, color: "#047857" },
  title: { fontSize: 20, fontWeight: 700 },
  number: { marginTop: 4, fontSize: 11, color: "#475569" },
  divider: { marginVertical: 14, borderBottomWidth: 1, borderBottomColor: "#e2e8f0" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "50%", marginBottom: 10 },
  label: { fontSize: 7, color: "#94a3b8", textTransform: "uppercase" },
  value: { marginTop: 2, fontSize: 9 },
  tableHeader: { flexDirection: "row", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: "#94a3b8", fontWeight: 700 },
  row: { flexDirection: "row", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: "#e2e8f0" },
  colProduct: { width: "55%" },
  colUnit: { width: "15%" },
  colQty: { width: "15%", textAlign: "right" },
  colDelivered: { width: "15%", textAlign: "right" },
  notes: { marginTop: 16, padding: 10, backgroundColor: "#f8fafc" },
  footer: { marginTop: 26, flexDirection: "row", justifyContent: "space-between" },
  signature: { width: "45%", borderTopWidth: 1, borderTopColor: "#94a3b8", paddingTop: 5, textAlign: "center", color: "#64748b" },
});

function formatDate(value: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(value));
}

export function DeliveryNotePdfDocument({ companyName, companyLogo, note, items }: Props) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            {companyLogo ? <Image src={companyLogo} style={{ width: 80, height: 40, objectFit: "contain", marginBottom: 4 }} /> : null}
            <Text style={styles.brand}>{companyName}</Text>
            <Text>Remito de entrega</Text>
          </View>
          <View>
            <Text style={styles.title}>REMITO</Text>
            <Text style={styles.number}>{note.number}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.grid}>
          <View style={styles.cell}><Text style={styles.label}>Operación</Text><Text style={styles.value}>{note.operationName}</Text></View>
          <View style={styles.cell}><Text style={styles.label}>Fecha de emisión</Text><Text style={styles.value}>{formatDate(note.issuedAt)}</Text></View>
          <View style={styles.cell}><Text style={styles.label}>Cliente</Text><Text style={styles.value}>{note.clientName ?? "-"}</Text></View>
          <View style={styles.cell}><Text style={styles.label}>Destino</Text><Text style={styles.value}>{note.location ?? ([note.clientAddress, note.clientCity].filter(Boolean).join(", ") || "-")}</Text></View>
          <View style={styles.cell}><Text style={styles.label}>Transportista</Text><Text style={styles.value}>{note.carrierName ?? "-"}</Text></View>
          <View style={styles.cell}><Text style={styles.label}>Fecha operación</Text><Text style={styles.value}>{formatDate(note.startsAt)}</Text></View>
          {note.deliveredAt ? <View style={styles.cell}><Text style={styles.label}>Entrega confirmada</Text><Text style={styles.value}>{formatDate(note.deliveredAt)}</Text></View> : null}
          {note.responsibleName ? <View style={styles.cell}><Text style={styles.label}>Responsable</Text><Text style={styles.value}>{note.responsibleName}</Text></View> : null}
        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.colProduct}>Producto</Text>
          <Text style={styles.colUnit}>Unidad</Text>
          <Text style={styles.colQty}>Remito</Text>
          <Text style={styles.colDelivered}>Entrega</Text>
        </View>
        {items.map((item, index) => (
          <View style={styles.row} key={`${item.nameSnapshot}-${index}`}>
            <Text style={styles.colProduct}>{item.nameSnapshot}</Text>
            <Text style={styles.colUnit}>{item.unitSnapshot ?? "-"}</Text>
            <Text style={styles.colQty}>{item.quantity}</Text>
            <Text style={styles.colDelivered}>{item.deliveredQuantity}</Text>
          </View>
        ))}

        {note.notes ? <View style={styles.notes}><Text style={styles.label}>Observaciones</Text><Text style={{ marginTop: 4 }}>{note.notes}</Text></View> : null}

        <View style={styles.footer}>
          <Text style={styles.signature}>Entregó</Text>
          <Text style={styles.signature}>Recibió conforme</Text>
        </View>
      </Page>
    </Document>
  );
}
