import { useState, type ReactNode } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, radius } from "../theme/tokens";
import { Text } from "./Text";
import { Skeleton } from "./Skeleton";
import { useResponsive } from "../hooks/useResponsive";

export type Column<T> = {
  key: string;
  title: string;
  flex?: number;
  align?: "left" | "right" | "center";
  render: (row: T) => ReactNode;
};

type TableProps<T> = {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  loading?: boolean;
  emptyMessage?: string;
  onRowPress?: (row: T) => void;
};

function alignToFlex(a?: "left" | "right" | "center") {
  return a === "right" ? "flex-end" : a === "center" ? "center" : "flex-start";
}

function Cell({ children }: { children: ReactNode }) {
  return typeof children === "string" || typeof children === "number" ? <Text variant="body">{children}</Text> : <>{children}</>;
}

// Sur téléphone, une ligne devient un petit bloc : première et dernière
// colonnes en haut, les autres dessous.
function CompactCells<T>({ row, columns }: { row: T; columns: Column<T>[] }) {
  const first = columns[0];
  const last = columns[columns.length - 1];
  const middle = columns.slice(1, -1);
  return (
    <View style={styles.compact}>
      <View style={styles.compactTop}>
        <View style={styles.compactMain}><Cell>{first.render(row)}</Cell></View>
        <Cell>{last.render(row)}</Cell>
      </View>
      <View style={styles.compactRest}>
        {middle.map((col) => {
          const rendered = col.render(row);
          // Un nombre seul ne veut rien dire sans le titre de sa colonne
          const bare = typeof rendered === "number" || (typeof rendered === "string" && /^\d+$/.test(rendered));
          return bare ? (
            <Text key={col.key} variant="caption" tone="muted">{col.title} : {rendered}</Text>
          ) : typeof rendered === "string" ? (
            <Text key={col.key} variant="caption" tone="muted">{rendered}</Text>
          ) : (
            <View key={col.key}>{rendered}</View>
          );
        })}
      </View>
    </View>
  );
}

// Une ligne du tableau, avec gestion du hover (affordance de cliquabilité).
function TableRow<T>({
  row,
  columns,
  onPress,
  isLast,
  compact,
}: {
  row: T;
  columns: Column<T>[];
  onPress?: (row: T) => void;
  isLast: boolean;
  compact: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const clickable = !!onPress;

  const content = (
    <View
      style={[
        styles.row,
        isLast ? styles.rowLast : null,
        clickable && hovered ? styles.rowHovered : null,
      ]}
    >
      {compact ? (
        <CompactCells row={row} columns={columns} />
      ) : (
        columns.map((col) => (
          <View key={col.key} style={{ flex: col.flex ?? 1, alignItems: alignToFlex(col.align) }}>
            <Cell>{col.render(row)}</Cell>
          </View>
        ))
      )}
      {/* Chevron : signale que la ligne est cliquable */}
      {clickable ? (
        <View style={styles.chevron}>
          <Feather name="chevron-right" size={16} color={hovered ? colors.primary : colors.textSubtle} />
        </View>
      ) : null}
    </View>
  );

  if (!clickable) return content;

  return (
    <Pressable
      onPress={() => onPress(row)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={styles.pressable}
    >
      {content}
    </Pressable>
  );
}

export function Table<T>({
  columns,
  data,
  keyExtractor,
  loading = false,
  emptyMessage = "Aucune donnée",
  onRowPress,
}: TableProps<T>) {
  const hasChevron = !!onRowPress;
  const { isMobile } = useResponsive();
  return (
    <View style={styles.container}>
      {/* En-tête */}
      {isMobile ? null : (
        <View style={styles.headerRow}>
          {columns.map((col) => (
            <View key={col.key} style={{ flex: col.flex ?? 1, alignItems: alignToFlex(col.align) }}>
              <Text variant="caption" tone="muted" weight="semibold">
                {col.title.toUpperCase()}
              </Text>
            </View>
          ))}
          {hasChevron ? <View style={styles.chevron} /> : null}
        </View>
      )}

      {/* Corps */}
      {loading ? (
        [0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={[styles.row, i === 4 ? styles.rowLast : null]}>
            {columns.map((col) => (
              <View key={col.key} style={{ flex: col.flex ?? 1 }}>
                <Skeleton width="70%" height={14} />
              </View>
            ))}
            {hasChevron ? <View style={styles.chevron} /> : null}
          </View>
        ))
      ) : data.length === 0 ? (
        <View style={styles.empty}>
          <Text tone="muted">{emptyMessage}</Text>
        </View>
      ) : (
        data.map((row, i) => (
          <TableRow
            key={keyExtractor(row)}
            row={row}
            columns={columns}
            onPress={onRowPress}
            isLast={i === data.length - 1}
            compact={isMobile}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surfaceAlt,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  compact: { flex: 1, gap: spacing.xs },
  compactTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  compactMain: { flex: 1 },
  compactRest: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: spacing.md, rowGap: spacing.xs },
  rowLast: { borderBottomWidth: 0 },
  rowHovered: { backgroundColor: colors.surfaceAlt },
  // cursor: pointer pour le web (ignoré sur natif)
  pressable: { cursor: "pointer" } as object,
  chevron: { width: 24, alignItems: "flex-end" },
  empty: { padding: spacing["3xl"], alignItems: "center" },
});