import { type ReactNode } from "react";
import { Modal as RNModal, ScrollView, View, Pressable, StyleSheet } from "react-native";
import { colors, spacing, radius, shadows } from "../theme/tokens";
import { Text } from "./Text";

type ModalProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
};

// Fenêtre modale pour les flux create/edit.
// Overlay sombre + panneau centré. Fermeture par clic sur l'overlay
// ou la croix.
export function Modal({ visible, onClose, title, children, footer }: ModalProps) {
  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        {/* stopPropagation : un clic dans le panneau ne ferme pas */}
        <Pressable style={styles.panel} onPress={(e) => e.stopPropagation()}>
          {title ? (
            <View style={styles.header}>
              <Text variant="heading">{title}</Text>
              <Pressable onPress={onClose} hitSlop={8}>
                <Text variant="heading" tone="muted">×</Text>
              </Pressable>
            </View>
          ) : null}
          {/* Le contenu défile si la fenêtre est plus petite que la modale */}
          <ScrollView showsVerticalScrollIndicator={false} style={styles.bodyScroll} contentContainerStyle={styles.body}>{children}</ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Pressable>
      </Pressable>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(42,37,33,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing["2xl"],
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing["2xl"],
    width: "100%",
    maxWidth: 480,
    maxHeight: "100%",
    gap: spacing.lg,
    ...shadows.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bodyScroll: { flexShrink: 1 },
  body: { gap: spacing.md },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: spacing.sm,
  },
});