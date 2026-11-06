import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

import type {
  QuoteDetailView,
  QuoteGroupView,
  QuoteItemView,
} from "./types";

type Props = {
  companyName: string;
  companyLogo?: string | null;
  quote: QuoteDetailView;
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 42,
    paddingBottom: 42,
    paddingHorizontal: 46,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1e293b",
    backgroundColor: "#ffffff",
  },

  brand: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#047857",
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },

  commercialLabel: {
    marginTop: 6,
    fontSize: 9,
    color: "#94a3b8",
  },

  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },

  validUntil: {
    fontSize: 9,
    color: "#64748b",
  },

  titleBlock: {
    marginTop: 30,
  },

  title: {
    fontSize: 24,
    lineHeight: 1.15,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },

  description: {
    marginTop: 10,
    maxWidth: 440,
    fontSize: 10,
    lineHeight: 1.55,
    color: "#64748b",
  },

  divider: {
    marginVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },

  eyebrow: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#94a3b8",
    textTransform: "uppercase",
    letterSpacing: 1.1,
  },

  clientName: {
    marginTop: 7,
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },

  clientLegalName: {
    marginTop: 4,
    fontSize: 9,
    color: "#64748b",
  },

  section: {
    marginTop: 26,
  },

  sectionTitle: {
    marginTop: 5,
    marginBottom: 12,
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },

  group: {
    marginBottom: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
  },

  groupHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },

  groupName: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },

  groupDescription: {
    marginTop: 4,
    maxWidth: 420,
    fontSize: 9,
    lineHeight: 1.45,
    color: "#64748b",
  },

  quantityBadge: {
    fontSize: 8,
    color: "#475569",
  },

  items: {
    marginTop: 10,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },

  item: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 6,
  },

  itemLeft: {
    flexGrow: 1,
    flexShrink: 1,
  },

  itemName: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
  },

  itemDescription: {
    marginTop: 3,
    fontSize: 8,
    lineHeight: 1.4,
    color: "#94a3b8",
  },

  itemQuantity: {
    fontSize: 8,
    color: "#64748b",
  },

  childGroup: {
    marginTop: 10,
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: "#d1fae5",
  },

  childGroupName: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
  },

  childGroupDescription: {
    marginTop: 3,
    fontSize: 8,
    lineHeight: 1.4,
    color: "#94a3b8",
  },

  notes: {
    marginTop: 24,
    padding: 14,
    borderRadius: 8,
    backgroundColor: "#f8fafc",
  },

  notesText: {
    marginTop: 7,
    fontSize: 9,
    lineHeight: 1.55,
    color: "#475569",
  },

  totalBox: {
    marginTop: 26,
    padding: 18,
    borderRadius: 10,
    backgroundColor: "#063b30",
  },

  totalLabel: {
    fontSize: 9,
    color: "#d1fae5",
  },

  totalValue: {
    marginTop: 7,
    fontSize: 24,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },

  totalNote: {
    marginTop: 8,
    fontSize: 8,
    lineHeight: 1.4,
    color: "#a7f3d0",
  },

  footer: {
    marginTop: 28,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    fontSize: 8,
    textAlign: "center",
    color: "#94a3b8",
  },
});

export function QuotePdfDocument({
  companyName,
  companyLogo,
  quote,
}: Props) {
  const rootGroups = quote.groups.filter(
    (group) => group.parentGroupId === null
  );

  const individualItems = quote.items.filter(
    (item) =>
      item.groupId === null &&
      item.type !== "RESOURCE"
  );

  function getChildGroups(parentGroupId: string) {
    return quote.groups.filter(
      (group) =>
        group.parentGroupId === parentGroupId
    );
  }

  function getCommercialItems(groupId: string) {
    return quote.items.filter(
      (item) =>
        item.groupId === groupId &&
        item.type !== "RESOURCE"
    );
  }

  function renderItem(item: QuoteItemView) {
    return (
      <View
        key={item.id}
        style={styles.item}
        wrap={false}
      >
        <View style={styles.itemLeft}>
          <Text style={styles.itemName}>
            {item.name}
          </Text>

          {item.description && (
            <Text style={styles.itemDescription}>
              {item.description}
            </Text>
          )}
        </View>

        <Text style={styles.itemQuantity}>
          {formatQuantity(
            item.quantity,
            item.unit
          )}
        </Text>
      </View>
    );
  }

  function renderGroup(
    group: QuoteGroupView,
    level = 0
  ): React.ReactNode {
    const items =
      getCommercialItems(group.id);

    const children =
      getChildGroups(group.id);

    if (level > 0) {
      return (
        <View
          key={group.id}
          style={styles.childGroup}
        >
          <View style={styles.groupHeader}>
            <View>
              <Text style={styles.childGroupName}>
                {group.name}
              </Text>

              {group.description && (
                <Text
                  style={
                    styles.childGroupDescription
                  }
                >
                  {group.description}
                </Text>
              )}
            </View>

            {group.quantity !== 1 && (
              <Text style={styles.quantityBadge}>
                x {formatNumber(group.quantity)}
              </Text>
            )}
          </View>

          {items.length > 0 && (
            <View style={styles.items}>
              {items.map(renderItem)}
            </View>
          )}

          {children.map((child) =>
            renderGroup(
              child,
              level + 1
            )
          )}
        </View>
      );
    }

    return (
      <View
        key={group.id}
        style={styles.group}
      >
        <View style={styles.groupHeader}>
          <View>
            <Text style={styles.groupName}>
              {group.name}
            </Text>

            {group.description && (
              <Text style={styles.groupDescription}>
                {group.description}
              </Text>
            )}
          </View>

          {group.quantity !== 1 && (
            <Text style={styles.quantityBadge}>
              x {formatNumber(group.quantity)}
            </Text>
          )}
        </View>

        {items.length > 0 && (
          <View style={styles.items}>
            {items.map(renderItem)}
          </View>
        )}

        {children.map((child) =>
          renderGroup(
            child,
            level + 1
          )
        )}
      </View>
    );
  }

  return (
    <Document
      title={quote.title}
      author={companyName}
      subject="Propuesta comercial"
      creator="Yacaré"
    >
      <Page
        size="A4"
        style={styles.page}
      >
        <View style={styles.headerTop}>
          <View>
            {companyLogo ? <Image src={companyLogo} style={{ width: 84, height: 42, objectFit: "contain", marginBottom: 6 }} /> : null}
            <Text style={styles.brand}>
              {companyName}
            </Text>

            <Text style={styles.commercialLabel}>
              Propuesta comercial
            </Text>
          </View>

          {quote.validUntil && (
            <Text style={styles.validUntil}>
              Válida hasta{" "}
              {formatDate(quote.validUntil)}
            </Text>
          )}
        </View>

        <View style={styles.titleBlock}>
          <Text style={styles.title}>
            {quote.title}
          </Text>

          {quote.description && (
            <Text style={styles.description}>
              {quote.description}
            </Text>
          )}
        </View>

        <View style={styles.divider} />

        <View>
          <Text style={styles.eyebrow}>
            Preparado para
          </Text>

          <Text style={styles.clientName}>
            {quote.client.name}
          </Text>

          {quote.client.legalName && (
            <Text style={styles.clientLegalName}>
              {quote.client.legalName}
            </Text>
          )}
        </View>

        {(rootGroups.length > 0 ||
          individualItems.length > 0) && (
          <View style={styles.section}>
            <Text style={styles.eyebrow}>
              Propuesta
            </Text>

            <Text style={styles.sectionTitle}>
              Contenido incluido
            </Text>

            {rootGroups.map((group) =>
              renderGroup(group)
            )}

            {individualItems.length > 0 && (
              <View style={styles.group}>
                <Text style={styles.groupName}>
                  Adicionales
                </Text>

                <View style={styles.items}>
                  {individualItems.map(
                    renderItem
                  )}
                </View>
              </View>
            )}
          </View>
        )}

        {quote.commercialNotes && (
          <View style={styles.notes}>
            <Text style={styles.eyebrow}>
              Observaciones
            </Text>

            <Text style={styles.notesText}>
              {quote.commercialNotes}
            </Text>
          </View>
        )}

        <View
          style={styles.totalBox}
          wrap={false}
        >
          <Text style={styles.totalLabel}>
            Total de la propuesta
          </Text>

          <Text style={styles.totalValue}>
            {formatCurrency(
              quote.totals.finalPrice,
              quote.currency
            )}
          </Text>

          <Text style={styles.totalNote}>
            Importe correspondiente a la propuesta comercial presentada.
          </Text>
        </View>

        <Text
          style={styles.footer}
          fixed
        >
          Propuesta generada con Yacaré
        </Text>
      </Page>
    </Document>
  );
}

function formatCurrency(
  value: number,
  currency: string
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }
  ).format(value);
}

function formatQuantity(
  quantity: number,
  unit: string | null
) {
  const formatted =
    formatNumber(quantity);

  return unit
    ? `${formatted} ${unit}`
    : `x ${formatted}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      maximumFractionDigits: 3,
    }
  ).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(
    "es-AR",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }
  ).format(new Date(value));
}