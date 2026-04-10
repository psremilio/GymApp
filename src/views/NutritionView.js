import React, { useState, useEffect, useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Modal,
  Alert,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Camera, CameraView } from 'expo-camera';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { BARCODE_DB } from '../logic/database';
import {
  cleanBarcode,
  fetchFoodByBarcode,
  isBarcodeQuery,
  searchFoodsByQuery,
} from '../logic/foodApi';
import Card from '../components/Card';
import Button from '../components/Button';
import WeeklySummaryChart from '../components/WeeklySummaryChart';

const AddFoodModal = ({ visible, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [p, setP] = useState('');
  const [c, setC] = useState('');
  const [f, setF] = useState('');

  const handleSave = () => {
    if (!name || !kcal || !p || !c || !f) {
      Alert.alert('Fehler', 'Bitte alle Felder ausfuellen.');
      return;
    }

    onSave({
      name,
      kcal: parseFloat(kcal),
      p: parseFloat(p),
      c: parseFloat(c),
      f: parseFloat(f),
    });

    setName('');
    setKcal('');
    setP('');
    setC('');
    setF('');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Neues Lebensmittel</Text>
          <TextInput style={styles.input} placeholder="Name (z.B. Apfel)" placeholderTextColor="#777" value={name} onChangeText={setName} />
          <TextInput style={styles.input} placeholder="Kalorien" placeholderTextColor="#777" keyboardType="numeric" value={kcal} onChangeText={setKcal} />
          <View style={styles.macroInputRow}>
            <TextInput style={styles.inputMacro} placeholder="Protein" placeholderTextColor="#777" keyboardType="numeric" value={p} onChangeText={setP} />
            <TextInput style={styles.inputMacro} placeholder="Carbs" placeholderTextColor="#777" keyboardType="numeric" value={c} onChangeText={setC} />
            <TextInput style={styles.inputMacro} placeholder="Fett" placeholderTextColor="#777" keyboardType="numeric" value={f} onChangeText={setF} />
          </View>
          <Button label="Speichern und hinzufuegen" onPress={handleSave} style={{ marginBottom: 10 }} />
          <Button label="Abbrechen" variant="secondary" onPress={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const NutritionView = ({ state, dispatch }) => {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);
  const [remoteQuery, setRemoteQuery] = useState('');
  const [manualBarcode, setManualBarcode] = useState('');
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState('');
  const [remoteResults, setRemoteResults] = useState([]);
  const [scannerBusy, setScannerBusy] = useState(false);
  const [scannerStatus, setScannerStatus] = useState('Richte Barcode-Scanner aus.');

  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await Camera.requestCameraPermissionsAsync();
        setHasPermission(status === 'granted');
      } else {
        setHasPermission(true);
      }
    })();
  }, []);

  const micros = state.foodLog.reduce((acc, item) => {
    Object.keys(item.micros || {}).forEach((key) => {
      acc[key] = (acc[key] || 0) + item.micros[key];
    });
    return acc;
  }, {});

  const macroTotals = useMemo(
    () => state.foodLog.reduce((acc, item) => ({
      p: acc.p + (item.p || 0),
      c: acc.c + (item.c || 0),
      f: acc.f + (item.f || 0),
    }), { p: 0, c: 0, f: 0 }),
    [state.foodLog]
  );

  const addFoodToLog = (food, successText) => {
    dispatch({ type: 'ADD_FOOD', payload: food });
    Alert.alert('Erfolg', successText || `${food.name} wurde hinzugefuegt.`);
  };

  const resolveFoodByBarcode = async (barcode) => {
    const cleanCode = cleanBarcode(barcode);
    const cachedFood = state.foodDB.find(
      (food) => food.barcode === cleanCode || food.id === `off-${cleanCode}`
    );
    if (cachedFood) return cachedFood;
    if (BARCODE_DB[cleanCode]) return BARCODE_DB[cleanCode];
    return fetchFoodByBarcode(cleanCode);
  };

  const handleSaveCustomFood = (food) => {
    dispatch({ type: 'ADD_CUSTOM_FOOD', payload: food });
    setModalOpen(false);
    Alert.alert('Erfolg', `${food.name} wurde gespeichert und zum Log hinzugefuegt.`);
  };

  const runRemoteLookup = async (input = remoteQuery) => {
    const query = input.trim();
    if (query.length < 2) {
      setRemoteError('Bitte Namen oder Barcode eingeben.');
      setRemoteResults([]);
      return;
    }

    setRemoteLoading(true);
    setRemoteError('');

    try {
      if (isBarcodeQuery(query)) {
        const match = await resolveFoodByBarcode(query);
        if (!match) {
          setRemoteResults([]);
          setRemoteError('Kein Produkt zu diesem Barcode gefunden.');
        } else {
          setRemoteResults([match]);
        }
      } else {
        const results = await searchFoodsByQuery(query);
        setRemoteResults(results);
        if (!results.length) {
          setRemoteError('Keine Online-Treffer gefunden.');
        }
      }
    } catch (error) {
      setRemoteResults([]);
      setRemoteError('Online-Suche aktuell nicht verfuegbar.');
    } finally {
      setRemoteLoading(false);
    }
  };

  const handleBarCodeScanned = async ({ data }) => {
    if (scannerBusy) return;

    setScannerBusy(true);
    setScannerStatus(`Suche Produkt ${cleanBarcode(data)}...`);

    try {
      const food = await resolveFoodByBarcode(data);
      if (!food) {
        Alert.alert('Kein Treffer', 'Zu diesem Barcode wurden keine Produktdaten gefunden.');
      } else {
        addFoodToLog(food, `${food.name} wurde per Barcode hinzugefuegt.`);
      }
      setScannerOpen(false);
    } catch (error) {
      Alert.alert('Fehler', 'Barcode konnte gerade nicht online geladen werden.');
    } finally {
      setScannerBusy(false);
      setScannerStatus('Richte Barcode-Scanner aus.');
    }
  };

  const lookupManualBarcode = async () => {
    const barcode = cleanBarcode(manualBarcode);
    if (barcode.length < 8) {
      Alert.alert('Fehler', 'Bitte einen gueltigen Barcode eingeben.');
      return;
    }

    setScannerBusy(true);
    setScannerStatus(`Suche Produkt ${barcode}...`);

    try {
      const food = await resolveFoodByBarcode(barcode);
      if (!food) {
        Alert.alert('Kein Treffer', 'Zu diesem Barcode wurden keine Produktdaten gefunden.');
      } else {
        addFoodToLog(food, `${food.name} wurde hinzugefuegt.`);
        setScannerOpen(false);
        setManualBarcode('');
      }
    } catch (error) {
      Alert.alert('Fehler', 'Barcode konnte gerade nicht geladen werden.');
    } finally {
      setScannerBusy(false);
      setScannerStatus('Richte Barcode-Scanner aus.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Ernaehrung</Text>
        <Text style={styles.subtitle}>Makros, Mikros, Barcode-Scan und echte Produktdaten an einem Ort.</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroLabel}>Heute</Text>
              <Text style={styles.heroTitle}>{state.foodLog.length} Eintraege im Log</Text>
            </View>
            <View style={styles.heroBadge}>
              <Feather name="target" size={16} color={COLORS.primary} />
              <Text style={styles.heroBadgeText}>{state.user.goals.kcal} kcal Ziel</Text>
            </View>
          </View>

          <View style={styles.macroGrid}>
            <View style={styles.macroCard}>
              <Text style={styles.macroLabel}>Protein</Text>
              <Text style={styles.macroValue}>{Math.round(macroTotals.p)}g</Text>
              <Text style={styles.macroMeta}>von {state.user.goals.p}g</Text>
            </View>
            <View style={styles.macroCard}>
              <Text style={styles.macroLabel}>Carbs</Text>
              <Text style={[styles.macroValue, { color: COLORS.secondary }]}>{Math.round(macroTotals.c)}g</Text>
              <Text style={styles.macroMeta}>von {state.user.goals.c}g</Text>
            </View>
            <View style={styles.macroCard}>
              <Text style={styles.macroLabel}>Fett</Text>
              <Text style={[styles.macroValue, { color: COLORS.warning }]}>{Math.round(macroTotals.f)}g</Text>
              <Text style={styles.macroMeta}>von {state.user.goals.f}g</Text>
            </View>
          </View>
        </Card>

        <WeeklySummaryChart log={state.foodLog} goals={state.user.goals} />

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Mikros</Text>
          <Text style={styles.sectionMeta}>schneller Check</Text>
        </View>
        <View style={styles.microsRow}>
          {['zn', 'mg'].map((micro) => (
            <Card key={micro} style={styles.microCard}>
              <Text style={styles.microLabel}>{micro.toUpperCase()}</Text>
              <Text style={styles.microValue}>{(micros[micro] || 0).toFixed(1)}</Text>
              <Text style={styles.microMeta}>von {state.user.goals[micro]} mg</Text>
            </Card>
          ))}
        </View>

        <Card style={styles.actionsCard}>
          <View style={styles.actionTextWrap}>
            <Text style={styles.cardTitle}>Lebensmittel erfassen</Text>
            <Text style={styles.cardText}>Barcode-Scan, Online-Suche oder manueller Eintrag.</Text>
          </View>
          <View style={styles.actionButtonsRow}>
            <Button label="Barcode" onPress={() => setScannerOpen(true)} icon="camera" style={styles.actionBtn} />
            <Button label="Manuell" onPress={() => setModalOpen(true)} icon="plus" style={styles.actionBtn} variant="secondary" />
          </View>
        </Card>

        <Card style={styles.lookupCard}>
          <View style={styles.lookupHeader}>
            <View>
              <Text style={styles.cardTitle}>Online Food Lookup</Text>
              <Text style={styles.cardText}>Name, Marke oder Barcode eingeben. Die Treffer kommen aus Open Food Facts.</Text>
            </View>
            <View style={styles.lookupBadge}>
              <Text style={styles.lookupBadgeText}>Live</Text>
            </View>
          </View>

          <TextInput
            style={styles.input}
            placeholder="z.B. Skyr, Chicken Breast oder 3274080005003"
            placeholderTextColor="#777"
            value={remoteQuery}
            onChangeText={setRemoteQuery}
            autoCapitalize="none"
          />

          <View style={styles.lookupActionsRow}>
            <Button
              label={isBarcodeQuery(remoteQuery) ? 'Barcode laden' : 'Online suchen'}
              icon="search"
              onPress={() => runRemoteLookup()}
              style={styles.lookupButton}
              disabled={remoteLoading}
            />
            <Button
              label="Leeren"
              variant="secondary"
              onPress={() => {
                setRemoteQuery('');
                setRemoteResults([]);
                setRemoteError('');
              }}
              style={styles.lookupButton}
            />
          </View>

          {remoteLoading && (
            <View style={styles.lookupStateRow}>
              <ActivityIndicator color={COLORS.primary} />
              <Text style={styles.lookupStateText}>Lade Produktdaten...</Text>
            </View>
          )}

          {remoteError.length > 0 && !remoteLoading && (
            <Text style={styles.lookupError}>{remoteError}</Text>
          )}

          {remoteResults.length > 0 && (
            <View style={styles.resultList}>
              {remoteResults.map((item) => (
                <Card key={`${item.id}-${item.barcode || item.name}`} style={styles.resultCard}>
                  <View style={styles.resultTopRow}>
                    <View style={styles.resultContent}>
                      <Text style={styles.cardTitle}>{item.name}</Text>
                      <View style={styles.foodMetaRow}>
                        {item.source && (
                          <View style={styles.foodMetaChip}>
                            <Text style={styles.foodMetaText}>{item.source}</Text>
                          </View>
                        )}
                        {item.servingLabel && (
                          <View style={styles.foodMetaChip}>
                            <Text style={styles.foodMetaText}>{item.servingLabel}</Text>
                          </View>
                        )}
                        {item.barcode && (
                          <View style={styles.foodMetaChip}>
                            <Text style={styles.foodMetaText}>{item.barcode}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.addFoodButton}
                      onPress={() => addFoodToLog(item)}
                      activeOpacity={0.85}
                    >
                      <Feather name="plus" size={18} color={COLORS.bg} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.foodMetaRow}>
                    <View style={styles.foodMetaChip}>
                      <Text style={styles.foodMetaText}>{item.kcal} kcal</Text>
                    </View>
                    <View style={styles.foodMetaChip}>
                      <Text style={styles.foodMetaText}>P {item.p}g</Text>
                    </View>
                    <View style={styles.foodMetaChip}>
                      <Text style={styles.foodMetaText}>C {item.c}g</Text>
                    </View>
                    <View style={styles.foodMetaChip}>
                      <Text style={styles.foodMetaText}>F {item.f}g</Text>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          )}
        </Card>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Heutige Eintraege</Text>
          <Text style={styles.sectionMeta}>{state.foodLog.length} total</Text>
        </View>

        {state.foodLog.length === 0 ? (
          <Card outlined>
            <Text style={styles.cardTitle}>Noch keine Lebensmittel im Log</Text>
            <Text style={styles.cardText}>Fuege ueber Barcode, Online-Suche oder manuellen Eintrag dein erstes Produkt hinzu.</Text>
          </Card>
        ) : (
          state.foodLog.slice().reverse().map((item, index) => (
            <Card key={`${item.name}-${item.timestamp}-${index}`} style={styles.foodCard}>
              <View style={styles.foodTopRow}>
                <Text style={styles.foodName}>{item.name}</Text>
                <Text style={styles.foodKcal}>{item.kcal} kcal</Text>
              </View>
              <View style={styles.foodMetaRow}>
                <View style={styles.foodMetaChip}>
                  <Text style={styles.foodMetaText}>P {item.p}g</Text>
                </View>
                <View style={styles.foodMetaChip}>
                  <Text style={styles.foodMetaText}>C {item.c}g</Text>
                </View>
                <View style={styles.foodMetaChip}>
                  <Text style={styles.foodMetaText}>F {item.f}g</Text>
                </View>
                {item.servingLabel && (
                  <View style={styles.foodMetaChip}>
                    <Text style={styles.foodMetaText}>{item.servingLabel}</Text>
                  </View>
                )}
                {item.source && (
                  <View style={styles.foodMetaChip}>
                    <Text style={styles.foodMetaText}>{item.source}</Text>
                  </View>
                )}
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <AddFoodModal visible={modalOpen} onClose={() => setModalOpen(false)} onSave={handleSaveCustomFood} />

      <Modal visible={scannerOpen} animationType="slide">
        <View style={styles.scannerScreen}>
          {hasPermission === null && <Text style={styles.emptyText}>Kamerazugriff wird angefordert...</Text>}
          {hasPermission === false && <Text style={styles.emptyText}>Kein Zugriff auf Kamera.</Text>}

          {hasPermission && (
            Platform.OS === 'web' ? (
              <View style={styles.scannerFallback}>
                <Card style={styles.webBarcodeCard}>
                  <Text style={styles.cardTitle}>Web-Fallback fuer Barcode</Text>
                  <Text style={styles.cardText}>Im Web ist der Live-Scanner hier eingeschraenkt. Gib den Barcode direkt ein.</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Barcode eingeben"
                    placeholderTextColor="#777"
                    keyboardType="numeric"
                    value={manualBarcode}
                    onChangeText={setManualBarcode}
                  />
                  <Button label="Barcode laden" icon="search" onPress={lookupManualBarcode} disabled={scannerBusy} />
                </Card>
              </View>
            ) : (
              <>
                <CameraView
                  style={StyleSheet.absoluteFillObject}
                  onBarcodeScanned={scannerBusy ? undefined : handleBarCodeScanned}
                  barcodeScannerSettings={{
                    barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'itf14'],
                  }}
                />
                <View style={styles.scannerOverlay}>
                  <View style={styles.scanFrame} />
                  <View style={styles.scannerInfoCard}>
                    {scannerBusy ? <ActivityIndicator color={COLORS.primary} /> : <Feather name="camera" size={18} color={COLORS.primary} />}
                    <Text style={styles.scannerInfoText}>{scannerStatus}</Text>
                  </View>
                </View>
              </>
            )
          )}

          <Button label="Abbrechen" variant="secondary" onPress={() => setScannerOpen(false)} style={styles.scannerCloseBtn} />
        </View>
      </Modal>
    </View>
  );
};

const baseInput = {
  backgroundColor: COLORS.surfaceRaised,
  color: COLORS.text,
  height: 52,
  borderRadius: 16,
  paddingHorizontal: 15,
  marginBottom: 12,
  borderWidth: 1,
  borderColor: COLORS.border,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  screenTitle: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '900',
  },
  subtitle: {
    color: COLORS.textSec,
    marginTop: 4,
    fontSize: 13,
  },
  content: {
    paddingBottom: 110,
  },
  heroCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  heroLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroTitle: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '800',
    marginTop: 6,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryMuted,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  heroBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 6,
  },
  macroGrid: {
    flexDirection: 'row',
  },
  macroCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginRight: 8,
  },
  macroLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  macroValue: {
    color: COLORS.primary,
    fontSize: 24,
    fontWeight: '900',
    marginTop: 8,
  },
  macroMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 4,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  microsRow: {
    flexDirection: 'row',
  },
  microCard: {
    flex: 1,
    marginRight: 8,
  },
  microLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  microValue: {
    color: COLORS.secondary,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 8,
  },
  microMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 4,
  },
  actionsCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  actionTextWrap: {
    marginBottom: 14,
  },
  actionButtonsRow: {
    flexDirection: 'row',
  },
  actionBtn: {
    flex: 1,
    marginRight: 8,
  },
  lookupCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  lookupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  lookupBadge: {
    backgroundColor: COLORS.secondaryMuted,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  lookupBadgeText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
  },
  lookupActionsRow: {
    flexDirection: 'row',
  },
  lookupButton: {
    flex: 1,
    marginRight: 8,
  },
  lookupStateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  lookupStateText: {
    color: COLORS.textSec,
    marginLeft: 10,
    fontSize: 13,
  },
  lookupError: {
    color: COLORS.warning,
    marginTop: 12,
    fontSize: 13,
    fontWeight: '700',
  },
  resultList: {
    marginTop: 14,
  },
  resultCard: {
    backgroundColor: COLORS.surfaceAlt,
  },
  resultTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  resultContent: {
    flex: 1,
    marginRight: 12,
  },
  addFoodButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  foodCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  foodTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  foodName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    marginRight: 12,
  },
  foodKcal: {
    color: COLORS.success,
    fontWeight: '800',
  },
  foodMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
  },
  foodMetaChip: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  foodMetaText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
  },
  emptyText: {
    color: COLORS.textSec,
    textAlign: 'center',
    marginTop: 40,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: baseInput,
  macroInputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
    gap: 10,
  },
  inputMacro: {
    flex: 1,
    ...baseInput,
  },
  scannerScreen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scannerFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  webBarcodeCard: {
    width: '100%',
    backgroundColor: COLORS.surfaceRaised,
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  scanFrame: {
    width: '82%',
    maxWidth: 320,
    aspectRatio: 1.55,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 28,
    backgroundColor: 'transparent',
  },
  scannerInfoCard: {
    position: 'absolute',
    bottom: 120,
    left: 24,
    right: 24,
    backgroundColor: 'rgba(5, 5, 5, 0.88)',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerInfoText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 10,
  },
  scannerCloseBtn: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
  },
});

export default NutritionView;
