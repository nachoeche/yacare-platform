import React from "react";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 30, fontSize: 8, fontFamily: "Helvetica" },
  title: { fontSize: 16, marginBottom: 4, fontWeight: 700 },
  subtitle: { fontSize: 9, color: "#555", marginBottom: 14 },
  section: { marginBottom: 14 },
  sectionTitle: { fontSize: 11, marginBottom: 5, fontWeight: 700 },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#ddd", paddingVertical: 3 },
  cell: { flex: 1, paddingRight: 5 },
  header: { fontWeight: 700, backgroundColor: "#f1f1f1" },
  empty: { color: "#777", paddingVertical: 6 },
});

function value(v: unknown) {
  if (v === null || v === undefined) return "";
  if (Array.isArray(v) || typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export async function renderReportingPdf(input: { companyName: string; title: string; period: string; sheets: Array<{ name: string; rows: Record<string, unknown>[] }> }) {
  const doc = (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <Text style={styles.title}>{input.title}</Text>
        <Text style={styles.subtitle}>{input.companyName} · {input.period}</Text>
        {input.sheets.map((sheet) => {
          const headers = sheet.rows.length ? Object.keys(sheet.rows[0]).slice(0, 8) : [];
          return <View key={sheet.name} style={styles.section}>
            <Text style={styles.sectionTitle}>{sheet.name}</Text>
            {!sheet.rows.length ? <Text style={styles.empty}>Sin datos</Text> : <>
              <View style={[styles.row, styles.header]}>{headers.map((h) => <Text key={h} style={styles.cell}>{h}</Text>)}</View>
              {sheet.rows.slice(0, 250).map((row, index) => <View key={index} style={styles.row}>{headers.map((h) => <Text key={h} style={styles.cell}>{value(row[h])}</Text>)}</View>)}
            </>}
          </View>;
        })}
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}
