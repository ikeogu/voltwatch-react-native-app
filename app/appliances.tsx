import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Modal,
  ActivityIndicator,
  Alert,
  TextInput,
  Platform,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { appliancesApi, referenceApi } from "../src/services/api";
import { useAppSelector } from "../src/store";
import {
  showSuccess,
  showError,
  VoltButton,
  VoltInput,
  Card,
  Divider,
  InlineError,
  InlineSuccess,
} from "../src/components/common";
import {
  Colors,
  Spacing,
  FontSize,
  FontFamily,
  Radius,
} from "../src/constants/theme";

const USAGE_PRESETS = [
  { label: "1 hr", hours: 1 },
  { label: "4 hrs", hours: 4 },
  { label: "8 hrs", hours: 8 },
  { label: "12 hrs", hours: 12 },
  { label: "24 hrs", hours: 24 },
];

export default function AppliancesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: dashData } = useAppSelector((s) => s.dashboard);

  const meterId = dashData?.meter?.id;

  const [appliances, setAppliances] = useState<any[]>([]);
  const [categories, setCategories] = useState<Record<string, any[]>>({});
  const [summary, setSummary] = useState({
    total_daily_kwh: 0,
    total_daily_ngn: 0,
    monthly_est_ngn: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editItem, setEditItem] = useState<any | null>(null);
  const [selectedType, setSelectedType] = useState<any | null>(null);
  const [customWatts, setCustomWatts] = useState("");
  const [dailyHours, setDailyHours] = useState(4);
  const [nickname, setNickname] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSuccess, setModalSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [meterId]);

  const loadData = async () => {
    if (!meterId) return;
    setLoading(true);
    try {
      const [appRes, catRes] = await Promise.all([
        appliancesApi.list(meterId),
        referenceApi.applianceTypes(),
      ]);
      setAppliances(appRes.data.appliances ?? []);
      setSummary({
        total_daily_kwh: appRes.data.total_daily_kwh ?? 0,
        total_daily_ngn: appRes.data.total_daily_ngn ?? 0,
        monthly_est_ngn: appRes.data.monthly_est_ngn ?? 0,
      });
      setCategories(catRes.data.categories ?? {});
    } catch {
      showError("Could not load appliances");
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditItem(null);
    setSelectedType(null);
    setCustomWatts("");
    setDailyHours(4);
    setNickname("");
    setModalError(null);
    setModalSuccess(null);
    setQuantity(1);
    setExpandedCat(Object.keys(categories)[0] ?? null);
    setShowAddModal(true);
  };

  const openEdit = (item: any) => {
    setEditItem(item);
    setCustomWatts(String(item.wattage));
    setDailyHours(item.daily_usage_hours ?? 4);
    setNickname(item.nickname ?? "");
    setModalError(null);
    setModalSuccess(null);
    setQuantity(item.quantity ?? 1);
    setSelectedType({
      id: item.appliance_type_id,
      name: item.name,
      icon: item.icon,
      typical_wattage: item.wattage,
    });
    setShowAddModal(true);
  };

  const handleSave = async () => {
    if (!selectedType) {
      showError("Please select an appliance type");
      return;
    }
    if (!meterId) {
      showError("Meter ID is missing");
      return;
    }
    const watts = parseFloat(
      customWatts || String(selectedType.typical_wattage),
    );
    if (isNaN(watts) || watts <= 0) {
      showError("Enter a valid wattage");
      return;
    }

    setSaving(true);
    try {
      if (editItem) {
        await appliancesApi.update(editItem.id, {
          wattage: watts,
          daily_hours: dailyHours,
          quantity,
          nickname: nickname || undefined,
        });
        showSuccess("Appliance updated");
      } else {
        await appliancesApi.create(meterId, {
          appliance_type_id: selectedType.id,
          quantity,
          wattage: watts,
          daily_hours: dailyHours,
          nickname: nickname || undefined,
        });
        setModalSuccess(`${selectedType.name} added successfully!`);
      }
      setModalError(null);
      setTimeout(() => {
        setShowAddModal(false);
        loadData();
      }, 1200);
    } catch (e: any) {
      const errors = e.response?.data?.errors;
      const firstError = errors ? (Object.values(errors)[0] as string[]) : null;
      const msg =
        firstError?.[0] ??
        e.response?.data?.message ??
        e.response?.data?.error?.message ??
        "Failed to save appliance";
      console.log("APPLIANCE SAVE ERROR:", JSON.stringify(e.response?.data));
      setModalError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: any) => {
    Alert.alert(
      "Remove Appliance",
      `Remove ${item.nickname ?? item.name} from your list?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            setDeleting(item.id);
            try {
              await appliancesApi.delete(item.id);
              showSuccess("Appliance removed");
              loadData();
            } catch {
              showError("Failed to remove appliance");
            } finally {
              setDeleting(null);
            }
          },
        },
      ],
    );
  };

  const formatNGN = (n: number) =>
    `₦${n.toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Appliances</Text>
        <TouchableOpacity onPress={openAdd} style={styles.addBtn}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.volt} size="large" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: insets.bottom + 40 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Summary */}
          {appliances.length > 0 && (
            <View style={styles.summaryRow}>
              <Card style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>DAILY EST.</Text>
                <Text style={styles.summaryVal}>
                  {summary.total_daily_kwh.toFixed(1)}
                  <Text style={styles.summaryUnit}> kWh</Text>
                </Text>
              </Card>
              <Card style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>DAILY COST</Text>
                <Text style={[styles.summaryVal, { color: Colors.orange }]}>
                  {formatNGN(summary.total_daily_ngn)}
                </Text>
              </Card>
              <Card style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>MONTHLY EST.</Text>
                <Text style={[styles.summaryVal, { color: Colors.red }]}>
                  {formatNGN(summary.monthly_est_ngn)}
                </Text>
              </Card>
            </View>
          )}

          {/* Appliance list */}
          {appliances.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={{ fontSize: 52, marginBottom: Spacing.lg }}>🔌</Text>
              <Text style={styles.emptyTitle}>No appliances yet</Text>
              <Text style={styles.emptySub}>
                Add your AC, fridge, TV and other devices to see how much each
                one costs daily.
              </Text>
              <VoltButton
                label="+ Add Appliance"
                onPress={openAdd}
                style={{ marginTop: Spacing.xl }}
              />
            </View>
          ) : (
            <View>
              <Text style={styles.sectionLabel}>YOUR APPLIANCES</Text>
              {appliances.map((item) => (
                <Card
                  key={item.id ?? String(Math.random())}
                  style={styles.applianceCard}
                >
                  <View style={styles.applianceRow}>
                    <View style={styles.applianceIcon}>
                      <Text style={{ fontSize: 22 }}>
                        {typeof item.icon === "string" ? item.icon : "🔌"}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.applianceName}>
                        {item.nickname || item.name || "Appliance"}
                      </Text>

                      <Text style={styles.applianceMeta}>
                        {Number(item.wattage ?? 0)}W ·{" "}
                        {Number(item.daily_usage_hours ?? 0)}h/day
                      </Text>
                    </View>

                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={styles.applianceCost}>
                        {formatNGN(Number(item.daily_cost_ngn ?? 0))}
                        <Text style={styles.applianceCostSub}>/day</Text>
                      </Text>

                      <Text style={styles.applianceKwh}>
                        {Number(item.daily_kwh ?? 0).toFixed(2)} kWh
                      </Text>
                    </View>
                  </View>

                  <Divider style={{ marginVertical: Spacing.sm }} />

                  <View style={styles.applianceActions}>
                    <TouchableOpacity
                      onPress={() => openEdit(item)}
                      style={styles.actionBtn}
                    >
                      <Text style={styles.actionEdit}>✏ Edit</Text>
                    </TouchableOpacity>

                    {deleting === item.id ? (
                      <ActivityIndicator color={Colors.red} size="small" />
                    ) : (
                      <TouchableOpacity
                        onPress={() => handleDelete(item)}
                        style={styles.actionBtn}
                      >
                        <Text style={styles.actionDelete}>✕ Remove</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </Card>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* Add / Edit Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={[styles.modal, { paddingTop: insets.top + Spacing.lg }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editItem ? "Edit Appliance" : "Add Appliance"}
            </Text>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 60 }}
          >
            <InlineError message={modalError} />
            <InlineSuccess message={modalSuccess} />

            {/* Type picker — only shown when adding */}
            {!editItem && (
              <View style={{ marginBottom: Spacing.lg }}>
                <Text style={styles.fieldLabel}>SELECT APPLIANCE TYPE</Text>
                {Object.entries(categories).map(([cat, types]) => (
                  <View key={cat}>
                    <TouchableOpacity
                      style={styles.catHeader}
                      onPress={() =>
                        setExpandedCat(expandedCat === cat ? null : cat)
                      }
                    >
                      <Text style={styles.catTitle}>{cat}</Text>
                      <Text
                        style={{
                          color: Colors.textMuted,
                          fontSize: FontSize.sm,
                        }}
                      >
                        {expandedCat === cat ? "▲" : "▼"}
                      </Text>
                    </TouchableOpacity>
                    {expandedCat === cat && (
                      <View style={styles.typeGrid}>
                        {types.map((type) => (
                          <TouchableOpacity
                            key={type.id}
                            style={[
                              styles.typeCard,
                              selectedType?.id === type.id &&
                                styles.typeCardSelected,
                            ]}
                            onPress={() => {
                              setSelectedType(type);
                              setCustomWatts(String(type.typical_wattage));
                            }}
                          >
                            <Text style={{ fontSize: 24 }}>
                              {type.icon ?? "🔌"}
                            </Text>
                            <Text
                              style={[
                                styles.typeName,
                                selectedType?.id === type.id && {
                                  color: Colors.volt,
                                },
                              ]}
                            >
                              {type.name}
                            </Text>
                            <Text style={styles.typeWatts}>
                              {type.typical_wattage}W
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* Selected type display when editing */}
            {editItem && selectedType && (
              <Card
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: Spacing.md,
                  marginBottom: Spacing.lg,
                }}
              >
                <Text style={{ fontSize: 28 }}>
                  {selectedType.icon ?? "🔌"}
                </Text>
                <Text
                  style={{
                    color: Colors.text,
                    fontFamily: FontFamily.dmBold,
                    fontSize: FontSize.md,
                  }}
                >
                  {selectedType.name}
                </Text>
              </Card>
            )}

            {/* Nickname */}
            <VoltInput
              label="NICKNAME (OPTIONAL)"
              placeholder={selectedType?.name ?? "e.g. Bedroom AC"}
              value={nickname}
              onChangeText={setNickname}
            />

            {/* Wattage */}
            <VoltInput
              label="WATTAGE (W)"
              placeholder={
                selectedType ? String(selectedType.typical_wattage) : "0"
              }
              value={customWatts}
              onChangeText={setCustomWatts}
              keyboardType="numeric"
              hint={
                selectedType
                  ? `Typical for ${selectedType.name}: ${selectedType.typical_wattage}W`
                  : undefined
              }
            />

            {/* Daily usage hours */}
            <Text style={styles.fieldLabel}>DAILY USAGE</Text>
            <View style={styles.hoursRow}>
              {USAGE_PRESETS.map((p) => (
                <TouchableOpacity
                  key={p.hours}
                  style={[
                    styles.hoursChip,
                    dailyHours === p.hours && styles.hoursChipSelected,
                  ]}
                  onPress={() => setDailyHours(p.hours)}
                >
                  <Text
                    style={[
                      styles.hoursChipText,
                      dailyHours === p.hours && {
                        color: Colors.black,
                        fontFamily: FontFamily.dmBold,
                      },
                    ]}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.hoursHint}>or enter custom hours:</Text>
            <View style={styles.customHoursRow}>
              <TouchableOpacity
                onPress={() => setDailyHours(Math.max(0.5, dailyHours - 0.5))}
                style={styles.stepper}
              >
                <Text style={styles.stepperText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.hoursDisplay}>{dailyHours}h</Text>
              <TouchableOpacity
                onPress={() => setDailyHours(Math.min(24, dailyHours + 0.5))}
                style={styles.stepper}
              >
                <Text style={styles.stepperText}>+</Text>
              </TouchableOpacity>
            </View>

            {/* Quantity */}
            <Text style={styles.fieldLabel}>QUANTITY</Text>
            <View style={[styles.customHoursRow, { marginBottom: Spacing.xl }]}>
              <TouchableOpacity
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
                style={styles.stepper}
              >
                <Text style={styles.stepperText}>−</Text>
              </TouchableOpacity>
              <View style={{ alignItems: "center", minWidth: 64 }}>
                <Text style={styles.hoursDisplay}>{quantity}</Text>
                <Text
                  style={{
                    color: Colors.textMuted,
                    fontSize: FontSize.xs,
                    fontFamily: FontFamily.dm,
                  }}
                >
                  {quantity === 1 ? "unit" : "units"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setQuantity(Math.min(20, quantity + 1))}
                style={styles.stepper}
              >
                <Text style={styles.stepperText}>+</Text>
              </TouchableOpacity>
            </View>

            {/* Live cost estimate */}
            {selectedType && customWatts && (
              <Card style={styles.estimateCard} glow>
                <Text style={styles.estimateLabel}>ESTIMATED DAILY COST</Text>
                <Text style={styles.estimateVal}>
                  {formatNGN(
                    Math.round(
                      (parseFloat(customWatts) / 1000) *
                        dailyHours *
                        225 *
                        quantity,
                    ),
                  )}
                  <Text
                    style={{ fontSize: FontSize.sm, color: Colors.textMuted }}
                  >
                    {" "}
                    /day
                  </Text>
                </Text>
                <Text style={styles.estimateSub}>
                  {(
                    (parseFloat(customWatts) / 1000) *
                    dailyHours *
                    quantity
                  ).toFixed(2)}{" "}
                  kWh × ₦225/kWh{quantity > 1 ? ` × ${quantity} units` : ""}{" "}
                  (approx)
                </Text>
              </Card>
            )}

            <VoltButton
              label={
                saving
                  ? "Saving..."
                  : editItem
                    ? "Save Changes"
                    : "Add Appliance"
              }
              onPress={handleSave}
              loading={saving}
              disabled={!selectedType}
              style={{ marginTop: Spacing.xl }}
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    color: Colors.textMuted,
    fontSize: FontSize.md,
    fontFamily: FontFamily.dm,
  },
  title: {
    fontFamily: FontFamily.syneExtraBold,
    fontSize: FontSize.xl,
    color: Colors.text,
  },
  addBtn: {
    backgroundColor: Colors.volt,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  addBtnText: {
    color: Colors.black,
    fontSize: FontSize.sm,
    fontFamily: FontFamily.syneExtraBold,
  },

  scroll: { padding: Spacing.xl },
  summaryRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  summaryCard: { flex: 1, padding: Spacing.md },
  summaryLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontFamily: FontFamily.syneExtraBold,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  summaryVal: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontFamily: FontFamily.syne,
  },
  summaryUnit: { fontSize: FontSize.xs, color: Colors.textMuted },

  sectionLabel: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontFamily: FontFamily.syneExtraBold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: Spacing.md,
  },

  applianceCard: { marginBottom: Spacing.md, padding: Spacing.md },
  applianceRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  applianceIcon: {
    width: 44,
    height: 44,
    backgroundColor: Colors.bg5,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  applianceName: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontFamily: FontFamily.dmBold,
  },
  applianceMeta: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontFamily: FontFamily.dm,
    marginTop: 2,
  },
  applianceCost: {
    color: Colors.volt,
    fontSize: FontSize.md,
    fontFamily: FontFamily.syne,
  },
  applianceCostSub: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontFamily: FontFamily.dm,
  },
  applianceKwh: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontFamily: FontFamily.dm,
    marginTop: 2,
  },
  applianceActions: { flexDirection: "row", justifyContent: "space-between" },
  actionBtn: { paddingVertical: 4, paddingHorizontal: Spacing.sm },
  actionEdit: {
    color: Colors.blue,
    fontSize: FontSize.sm,
    fontFamily: FontFamily.dmMedium,
  },
  actionDelete: {
    color: Colors.red,
    fontSize: FontSize.sm,
    fontFamily: FontFamily.dmMedium,
  },

  emptyState: { alignItems: "center", paddingVertical: 60 },
  emptyTitle: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontFamily: FontFamily.syne,
    marginBottom: Spacing.sm,
  },
  emptySub: {
    color: Colors.textMuted,
    fontSize: FontSize.sm,
    fontFamily: FontFamily.dm,
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 280,
  },

  // Modal
  modal: { flex: 1, backgroundColor: Colors.bg, paddingHorizontal: Spacing.xl },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  modalTitle: {
    fontFamily: FontFamily.syneExtraBold,
    fontSize: FontSize.xl,
    color: Colors.text,
  },
  modalClose: {
    color: Colors.textMuted,
    fontSize: FontSize.xl,
    padding: Spacing.sm,
  },

  fieldLabel: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontFamily: FontFamily.syneExtraBold,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: Spacing.sm,
  },

  catHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  catTitle: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontFamily: FontFamily.dmBold,
  },
  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  typeCard: {
    width: "30%",
    backgroundColor: Colors.bg4,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.sm,
    alignItems: "center",
    gap: 4,
  },
  typeCardSelected: {
    borderColor: Colors.volt,
    backgroundColor: Colors.voltSubtle,
  },
  typeName: {
    color: Colors.text,
    fontSize: 11,
    fontFamily: FontFamily.dmMedium,
    textAlign: "center",
  },
  typeWatts: {
    color: Colors.textMuted,
    fontSize: 10,
    fontFamily: FontFamily.dm,
  },

  hoursRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    flexWrap: "wrap",
  },
  hoursChip: {
    backgroundColor: Colors.bg4,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  hoursChipSelected: { backgroundColor: Colors.volt, borderColor: Colors.volt },
  hoursChipText: {
    color: Colors.text,
    fontSize: FontSize.sm,
    fontFamily: FontFamily.dm,
  },
  hoursHint: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontFamily: FontFamily.dm,
    marginBottom: Spacing.sm,
  },
  customHoursRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  stepper: {
    width: 40,
    height: 40,
    backgroundColor: Colors.bg4,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stepperText: {
    color: Colors.text,
    fontSize: FontSize.xl,
    fontFamily: FontFamily.syne,
  },
  hoursDisplay: {
    color: Colors.text,
    fontSize: FontSize.xl,
    fontFamily: FontFamily.syne,
    minWidth: 48,
    textAlign: "center",
  },

  estimateCard: { marginBottom: Spacing.lg, padding: Spacing.lg },
  estimateLabel: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontFamily: FontFamily.syneExtraBold,
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  estimateVal: {
    color: Colors.volt,
    fontSize: FontSize.xxxl,
    fontFamily: FontFamily.syne,
  },
  estimateSub: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontFamily: FontFamily.dm,
    marginTop: 4,
  },
});
