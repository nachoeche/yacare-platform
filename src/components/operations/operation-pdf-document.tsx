import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

type Requirement = {
  name: string;
  unit: string | null;
  quantity: number;
};

type Props = {
  companyName: string;
  companyLogo?: string | null;

  operation: {
    name: string;
    description: string | null;

    type: string;
    status: string;
    origin: string;

    startsAt:
      | string
      | null;

    endsAt:
      | string
      | null;

    location:
      | string
      | null;

    internalNotes:
      | string
      | null;

    clientName:
      | string
      | null;

    quoteTitle:
      | string
      | null;
  };

  requirements: {
    products:
      Requirement[];

    services:
      Requirement[];

    resources:
      Requirement[];

    estimatedCost:
      number;
  };
};

const styles =
  StyleSheet.create({
    page: {
      padding: 40,
      fontSize: 10,
      color: "#0f172a",
    },

    brand: {
      fontSize: 13,
      fontWeight: 700,
      color: "#047857",
    },

    eyebrow: {
      marginTop: 4,
      fontSize: 8,
      color: "#64748b",
      textTransform:
        "uppercase",
    },

    title: {
      marginTop: 14,
      fontSize: 22,
      fontWeight: 700,
    },

    description: {
      marginTop: 6,
      color: "#475569",
      lineHeight: 1.4,
    },

    divider: {
      marginVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor:
        "#e5e7eb",
    },

    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
    },

    cell: {
      width: "50%",
      marginBottom: 12,
    },

    label: {
      fontSize: 7,
      color: "#94a3b8",
      textTransform:
        "uppercase",
    },

    value: {
      marginTop: 3,
      fontSize: 10,
    },

    sectionTitle: {
      marginBottom: 10,
      fontSize: 13,
      fontWeight: 700,
    },

    requirementTitle: {
      marginTop: 10,
      marginBottom: 5,
      fontSize: 9,
      fontWeight: 700,
    },

    row: {
      flexDirection: "row",
      justifyContent:
        "space-between",
      paddingVertical: 4,
      borderBottomWidth: 1,
      borderBottomColor:
        "#f1f5f9",
    },

    muted: {
      color: "#94a3b8",
    },

    totalBox: {
      marginTop: 18,
      padding: 12,
      backgroundColor:
        "#f8fafc",
    },

    totalLabel: {
      fontSize: 8,
      color: "#64748b",
    },

    total: {
      marginTop: 4,
      fontSize: 18,
      fontWeight: 700,
    },

    notes: {
      marginTop: 6,
      lineHeight: 1.5,
    },
  });

export function OperationPdfDocument({
  companyName,
  companyLogo,
  operation,
  requirements,
}: Props) {
  return (
    <Document>
      <Page
        size="A4"
        style={styles.page}
      >
        {companyLogo ? <Image src={companyLogo} style={{ width: 90, height: 45, objectFit: "contain", marginBottom: 8 }} /> : null}
        <Text
          style={styles.brand}
        >
          {companyName}
        </Text>

        <Text
          style={
            styles.eyebrow
          }
        >
          Hoja de operación
        </Text>

        <Text
          style={styles.title}
        >
          {operation.name}
        </Text>

        {operation.description ? (
          <Text
            style={
              styles.description
            }
          >
            {
              operation.description
            }
          </Text>
        ) : null}

        <View
          style={styles.divider}
        />

        <View
          style={styles.grid}
        >
          <Info
            label="Cliente"
            value={
              operation.clientName ??
              "Sin cliente"
            }
          />

          <Info
            label="Tipo"
            value={
              typeLabel(
                operation.type
              )
            }
          />

          <Info
            label="Estado"
            value={
              statusLabel(
                operation.status
              )
            }
          />

          <Info
            label="Origen"
            value={
              operation.origin ===
              "QUOTE"
                ? "Presupuesto"
                : "Manual"
            }
          />

          <Info
            label="Inicio"
            value={
              formatDate(
                operation.startsAt
              )
            }
          />

          <Info
            label="Fin"
            value={
              formatDate(
                operation.endsAt
              )
            }
          />

          <Info
            label="Ubicación"
            value={
              operation.location ??
              "Sin ubicación"
            }
          />

          {operation.quoteTitle ? (
            <Info
              label="Presupuesto"
              value={
                operation.quoteTitle
              }
            />
          ) : null}
        </View>

        <View
          style={styles.divider}
        />

        <Text
          style={
            styles.sectionTitle
          }
        >
          Necesidades consolidadas
        </Text>

        <RequirementList
          title="Productos"
          items={
            requirements.products
          }
        />

        <RequirementList
          title="Servicios"
          items={
            requirements.services
          }
        />

        <RequirementList
          title="Recursos"
          items={
            requirements.resources
          }
        />

        <View
          style={
            styles.totalBox
          }
        >
          <Text
            style={
              styles.totalLabel
            }
          >
            COSTO ESTIMADO
          </Text>

          <Text
            style={styles.total}
          >
            {formatMoney(
              requirements.estimatedCost
            )}
          </Text>
        </View>

        {operation.internalNotes ? (
          <>
            <View
              style={
                styles.divider
              }
            />

            <Text
              style={
                styles.sectionTitle
              }
            >
              Notas internas
            </Text>

            <Text
              style={
                styles.notes
              }
            >
              {
                operation.internalNotes
              }
            </Text>
          </>
        ) : null}
      </Page>
    </Document>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View
      style={styles.cell}
    >
      <Text
        style={styles.label}
      >
        {label}
      </Text>

      <Text
        style={styles.value}
      >
        {value}
      </Text>
    </View>
  );
}

function RequirementList({
  title,
  items,
}: {
  title: string;

  items: Requirement[];
}) {
  return (
    <View>
      <Text
        style={
          styles.requirementTitle
        }
      >
        {title}
      </Text>

      {items.length ===
      0 ? (
        <Text
          style={styles.muted}
        >
          Sin registros
        </Text>
      ) : (
        items.map(
          (
            item,
            index
          ) => (
            <View
              key={`${item.name}-${index}`}
              style={styles.row}
            >
              <Text>
                {item.name}
              </Text>

              <Text>
                {formatQuantity(
                  item.quantity
                )}

                {item.unit
                  ? ` ${item.unit}`
                  : ""}
              </Text>
            </View>
          )
        )
      )}
    </View>
  );
}

function formatQuantity(
  value: number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      maximumFractionDigits:
        3,
    }
  ).format(value);
}

function formatMoney(
  value: number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      style: "currency",
      currency: "ARS",
    }
  ).format(value);
}

function formatDate(
  value:
    string | null
) {
  if (!value) {
    return "Sin definir";
  }

  return new Intl.DateTimeFormat(
    "es-AR",
    {
      dateStyle: "medium",
      timeStyle: "short",
    }
  ).format(
    new Date(value)
  );
}

function typeLabel(
  type: string
) {
  return {
    EVENT: "Evento",
    SALE: "Venta",
    ORDER: "Pedido",
    RENTAL: "Alquiler",
    SERVICE: "Servicio",
    INTERNAL: "Interna",
    OTHER: "Otra",
  }[type] ?? type;
}

function statusLabel(
  status: string
) {
  return {
    DRAFT: "Borrador",
    PLANNED: "Planificada",
    IN_PREPARATION:
      "En preparación",
    IN_PROGRESS:
      "En curso",
    COMPLETED:
      "Completada",
    CANCELLED:
      "Cancelada",
  }[status] ?? status;
}