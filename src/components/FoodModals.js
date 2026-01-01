import React, { useState, useMemo, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    Modal,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
    KeyboardAvoidingView,
    Platform,
    FlatList,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { MICRO_RDA } from '../logic/database';
import Button from './Button';

// Modal für Lebensmittel-Details mit Gramm-Eingabe und Live-Berechnung
export const FoodDetailModal = ({ visible, onClose, food, onSave }) => {
    const [grams, setGrams] = useState('100');

    if (!food) return null;

    // Basis-Werte (pro 100g)
    const baseKcal = food.kcal || 0;
    const baseP = food.p || 0;
    const baseC = food.c || 0;
    const baseF = food.f || 0;
    const baseMicros = food.micros || {};

    // Berechne aktuelle Werte basierend auf Gramm
    const gramsNum = parseFloat(grams) || 0;
    const multiplier = gramsNum / 100;

    const currentValues = useMemo(() => ({
        kcal: Math.round(baseKcal * multiplier),
        p: Math.round(baseP * multiplier * 10) / 10,
        c: Math.round(baseC * multiplier * 10) / 10,
        f: Math.round(baseF * multiplier * 10) / 10,
        micros: Object.keys(baseMicros).reduce((acc, key) => {
            acc[key] = Math.round((baseMicros[key] || 0) * multiplier * 100) / 100;
            return acc;
        }, {}),
    }), [gramsNum, baseKcal, baseP, baseC, baseF, baseMicros]);

    const handleSave = () => {
        if (gramsNum <= 0) {
            Alert.alert('Fehler', 'Bitte gib eine gültige Grammzahl ein.');
            return;
        }
        onSave({
            ...food,
            grams: gramsNum,
            kcal: currentValues.kcal,
            p: currentValues.p,
            c: currentValues.c,
            f: currentValues.f,
            micros: currentValues.micros,
        });
        onClose();
    };

    // Quick-Portionen
    const quickPortions = [
        { label: '50g', value: '50' },
        { label: '100g', value: '100' },
        { label: '150g', value: '150' },
        { label: '200g', value: '200' },
        { label: '250g', value: '250' },
    ];

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={styles.modalContainer}
            >
                <View style={styles.modalContent}>
                    {/* Header */}
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>{food.name}</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Feather name="x" size={24} color={COLORS.textSec} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        {/* Gramm-Eingabe */}
                        <View style={styles.gramsSection}>
                            <Text style={styles.sectionLabel}>Menge (Gramm)</Text>
                            <View style={styles.gramsInputRow}>
                                <TextInput
                                    style={styles.gramsInput}
                                    value={grams}
                                    onChangeText={setGrams}
                                    keyboardType="numeric"
                                    placeholder="100"
                                    placeholderTextColor={COLORS.textSec}
                                />
                                <Text style={styles.gramsUnit}>g</Text>
                            </View>

                            {/* Quick-Portionen */}
                            <View style={styles.quickPortions}>
                                {quickPortions.map(p => (
                                    <TouchableOpacity
                                        key={p.value}
                                        style={[styles.quickPortionBtn, grams === p.value && styles.quickPortionActive]}
                                        onPress={() => setGrams(p.value)}
                                    >
                                        <Text style={[
                                            styles.quickPortionText,
                                            grams === p.value && styles.quickPortionTextActive
                                        ]}>
                                            {p.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Nährwert-Übersicht */}
                        <View style={styles.nutritionOverview}>
                            <Text style={styles.sectionLabel}>Nährwerte für {grams}g</Text>

                            {/* Kalorien */}
                            <View style={styles.calorieRow}>
                                <View style={styles.calorieCircle}>
                                    <Text style={styles.calorieValue}>{currentValues.kcal}</Text>
                                    <Text style={styles.calorieUnit}>kcal</Text>
                                </View>
                            </View>

                            {/* Makros */}
                            <View style={styles.macrosRow}>
                                <View style={styles.macroItem}>
                                    <View style={[styles.macroDot, { backgroundColor: COLORS.chart.p }]} />
                                    <Text style={styles.macroLabel}>Protein</Text>
                                    <Text style={[styles.macroValue, { color: COLORS.chart.p }]}>{currentValues.p}g</Text>
                                </View>
                                <View style={styles.macroItem}>
                                    <View style={[styles.macroDot, { backgroundColor: COLORS.chart.c }]} />
                                    <Text style={styles.macroLabel}>Carbs</Text>
                                    <Text style={[styles.macroValue, { color: COLORS.chart.c }]}>{currentValues.c}g</Text>
                                </View>
                                <View style={styles.macroItem}>
                                    <View style={[styles.macroDot, { backgroundColor: COLORS.chart.f }]} />
                                    <Text style={styles.macroLabel}>Fett</Text>
                                    <Text style={[styles.macroValue, { color: COLORS.chart.f }]}>{currentValues.f}g</Text>
                                </View>
                            </View>

                            {/* Mikronährstoffe */}
                            {Object.keys(currentValues.micros).length > 0 && (
                                <View style={styles.microsSection}>
                                    <Text style={styles.microsTitle}>Mikronährstoffe</Text>
                                    <View style={styles.microsGrid}>
                                        {Object.entries(currentValues.micros).map(([key, value]) => {
                                            const microInfo = MICRO_RDA[key];
                                            if (!microInfo || value === 0) return null;
                                            const rda = microInfo.rda || 1;
                                            const percent = Math.round((value / rda) * 100);

                                            return (
                                                <View key={key} style={styles.microItem}>
                                                    <Text style={styles.microName}>{microInfo.name}</Text>
                                                    <View style={styles.microBarBg}>
                                                        <View
                                                            style={[
                                                                styles.microBarFill,
                                                                {
                                                                    width: `${Math.min(percent, 100)}%`,
                                                                    backgroundColor: percent >= 100 ? COLORS.success : COLORS.warning,
                                                                }
                                                            ]}
                                                        />
                                                    </View>
                                                    <Text style={styles.microValue}>
                                                        {value.toFixed(1)}{microInfo.unit} ({percent}%)
                                                    </Text>
                                                </View>
                                            );
                                        })}
                                    </View>
                                </View>
                            )}

                            {/* Basis-Info */}
                            <View style={styles.baseInfo}>
                                <Text style={styles.baseInfoText}>
                                    Basis (pro 100g): {baseKcal} kcal • P: {baseP}g • C: {baseC}g • F: {baseF}g
                                </Text>
                            </View>
                        </View>
                    </ScrollView>

                    <Button label="Hinzufügen" onPress={handleSave} style={{ marginTop: 16 }} />
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

// Verbessertes AddFood Modal
export const EnhancedAddFoodModal = ({ visible, onClose, onSave, foodDB }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [customMode, setCustomMode] = useState(false);
    const [selectedFood, setSelectedFood] = useState(null);

    // Custom Food Fields
    const [name, setName] = useState('');
    const [kcal, setKcal] = useState('');
    const [p, setP] = useState('');
    const [c, setC] = useState('');
    const [f, setF] = useState('');
    const [showMicros, setShowMicros] = useState(false);
    const [micros, setMicros] = useState({});

    const filteredFoods = useMemo(() => {
        if (!searchQuery) return foodDB.slice(0, 15);
        return foodDB.filter(food =>
            food.name.toLowerCase().includes(searchQuery.toLowerCase())
        ).slice(0, 20);
    }, [searchQuery, foodDB]);

    const resetForm = () => {
        setName(''); setKcal(''); setP(''); setC(''); setF('');
        setSearchQuery(''); setCustomMode(false);
        setMicros({}); setShowMicros(false);
        setSelectedFood(null);
    };

    const handleSelectFood = (food) => {
        setSelectedFood(food);
    };

    const handleSaveFromDetail = (foodWithGrams) => {
        onSave(foodWithGrams);
        resetForm();
        onClose();
    };

    const handleSaveCustom = () => {
        if (!name || !kcal || !p || !c || !f) {
            Alert.alert('Fehler', 'Bitte alle Pflichtfelder ausfüllen.');
            return;
        }

        const customFood = {
            id: `custom_${Date.now()}`,
            name,
            kcal: parseFloat(kcal),
            p: parseFloat(p),
            c: parseFloat(c),
            f: parseFloat(f),
            micros: Object.keys(micros).reduce((acc, key) => {
                if (micros[key]) acc[key] = parseFloat(micros[key]);
                return acc;
            }, {}),
            grams: 100,
            isCustom: true,
        };

        onSave(customFood);
        resetForm();
        onClose();
    };

    return (
        <>
            <Modal visible={visible && !selectedFood} animationType="slide" transparent>
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={styles.modalContainer}
                >
                    <View style={styles.modalContent}>
                        {/* Header */}
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                {customMode ? 'Eigenes Lebensmittel' : 'Lebensmittel hinzufügen'}
                            </Text>
                            <TouchableOpacity onPress={() => { resetForm(); onClose(); }}>
                                <Feather name="x" size={24} color={COLORS.textSec} />
                            </TouchableOpacity>
                        </View>

                        {/* Toggle */}
                        <View style={styles.toggleRow}>
                            <TouchableOpacity
                                style={[styles.toggleBtn, !customMode && styles.toggleBtnActive]}
                                onPress={() => setCustomMode(false)}
                            >
                                <Feather name="search" size={16} color={!customMode ? COLORS.bg : COLORS.textSec} />
                                <Text style={[styles.toggleText, !customMode && styles.toggleTextActive]}>Suchen</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.toggleBtn, customMode && styles.toggleBtnActive]}
                                onPress={() => setCustomMode(true)}
                            >
                                <Feather name="plus" size={16} color={customMode ? COLORS.bg : COLORS.textSec} />
                                <Text style={[styles.toggleText, customMode && styles.toggleTextActive]}>Manuell</Text>
                            </TouchableOpacity>
                        </View>

                        {customMode ? (
                            // Custom Mode
                            <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
                                <Text style={styles.inputLabel}>Name des Lebensmittels</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="z.B. Hähnchenbrust"
                                    placeholderTextColor={COLORS.textSec}
                                    value={name}
                                    onChangeText={setName}
                                />

                                <Text style={styles.inputLabel}>Nährwerte pro 100g</Text>
                                <View style={styles.nutritionInputGrid}>
                                    <View style={styles.nutritionInputItem}>
                                        <Text style={styles.nutritionInputLabel}>Kalorien</Text>
                                        <TextInput
                                            style={styles.nutritionInput}
                                            placeholder="kcal"
                                            placeholderTextColor={COLORS.textSec}
                                            keyboardType="numeric"
                                            value={kcal}
                                            onChangeText={setKcal}
                                        />
                                    </View>
                                    <View style={styles.nutritionInputItem}>
                                        <Text style={[styles.nutritionInputLabel, { color: COLORS.chart.p }]}>Protein</Text>
                                        <TextInput
                                            style={[styles.nutritionInput, { borderColor: COLORS.chart.p }]}
                                            placeholder="g"
                                            placeholderTextColor={COLORS.textSec}
                                            keyboardType="numeric"
                                            value={p}
                                            onChangeText={setP}
                                        />
                                    </View>
                                    <View style={styles.nutritionInputItem}>
                                        <Text style={[styles.nutritionInputLabel, { color: COLORS.chart.c }]}>Carbs</Text>
                                        <TextInput
                                            style={[styles.nutritionInput, { borderColor: COLORS.chart.c }]}
                                            placeholder="g"
                                            placeholderTextColor={COLORS.textSec}
                                            keyboardType="numeric"
                                            value={c}
                                            onChangeText={setC}
                                        />
                                    </View>
                                    <View style={styles.nutritionInputItem}>
                                        <Text style={[styles.nutritionInputLabel, { color: COLORS.chart.f }]}>Fett</Text>
                                        <TextInput
                                            style={[styles.nutritionInput, { borderColor: COLORS.chart.f }]}
                                            placeholder="g"
                                            placeholderTextColor={COLORS.textSec}
                                            keyboardType="numeric"
                                            value={f}
                                            onChangeText={setF}
                                        />
                                    </View>
                                </View>

                                {/* Mikronährstoffe Expander */}
                                <TouchableOpacity
                                    style={styles.microsToggle}
                                    onPress={() => setShowMicros(!showMicros)}
                                >
                                    <Text style={styles.microsToggleText}>Mikronährstoffe hinzufügen</Text>
                                    <Feather name={showMicros ? "chevron-up" : "chevron-down"} size={20} color={COLORS.secondary} />
                                </TouchableOpacity>

                                {showMicros && (
                                    <View style={styles.microsInputGrid}>
                                        {Object.entries(MICRO_RDA).map(([key, info]) => (
                                            <View key={key} style={styles.microInputItem}>
                                                <Text style={styles.microInputLabel}>{info.name}</Text>
                                                <View style={styles.microInputRow}>
                                                    <TextInput
                                                        style={styles.microInput}
                                                        placeholder="0"
                                                        placeholderTextColor={COLORS.textSec}
                                                        keyboardType="numeric"
                                                        value={micros[key] || ''}
                                                        onChangeText={(val) => setMicros({ ...micros, [key]: val })}
                                                    />
                                                    <Text style={styles.microInputUnit}>{info.unit}</Text>
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                )}

                                <Button
                                    label="Speichern"
                                    onPress={handleSaveCustom}
                                    style={{ marginTop: 20, marginBottom: 20 }}
                                />
                            </ScrollView>
                        ) : (
                            // Search Mode
                            <>
                                <View style={styles.searchContainer}>
                                    <Feather name="search" size={20} color={COLORS.textSec} />
                                    <TextInput
                                        style={styles.searchInput}
                                        placeholder="Lebensmittel suchen..."
                                        placeholderTextColor={COLORS.textSec}
                                        value={searchQuery}
                                        onChangeText={setSearchQuery}
                                        autoFocus
                                    />
                                    {searchQuery.length > 0 && (
                                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                                            <Feather name="x" size={18} color={COLORS.textSec} />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                <FlatList
                                    data={filteredFoods}
                                    keyExtractor={(item) => item.id}
                                    style={styles.foodList}
                                    showsVerticalScrollIndicator={false}
                                    renderItem={({ item }) => (
                                        <TouchableOpacity
                                            style={styles.foodListItem}
                                            onPress={() => handleSelectFood(item)}
                                        >
                                            <View style={styles.foodListInfo}>
                                                <Text style={styles.foodListName}>{item.name}</Text>
                                                <Text style={styles.foodListMacros}>
                                                    {item.kcal} kcal • P: {item.p}g • C: {item.c}g • F: {item.f}g
                                                </Text>
                                            </View>
                                            <View style={styles.foodListArrow}>
                                                <Feather name="chevron-right" size={20} color={COLORS.textSec} />
                                            </View>
                                        </TouchableOpacity>
                                    )}
                                    ListEmptyComponent={
                                        <View style={styles.emptyList}>
                                            <MaterialCommunityIcons name="food-off" size={48} color={COLORS.textSec} />
                                            <Text style={styles.emptyListText}>Keine Lebensmittel gefunden</Text>
                                            <TouchableOpacity onPress={() => setCustomMode(true)}>
                                                <Text style={styles.emptyListLink}>Eigenes erstellen</Text>
                                            </TouchableOpacity>
                                        </View>
                                    }
                                />
                            </>
                        )}
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* Detail Modal */}
            <FoodDetailModal
                visible={!!selectedFood}
                onClose={() => setSelectedFood(null)}
                food={selectedFood}
                onSave={handleSaveFromDetail}
            />
        </>
    );
};

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.9)',
        justifyContent: 'flex-end'
    },
    modalContent: {
        backgroundColor: COLORS.surface,
        padding: 24,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '90%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20
    },
    modalTitle: {
        color: COLORS.text,
        fontSize: 20,
        fontWeight: 'bold'
    },

    // Toggle
    toggleRow: {
        flexDirection: 'row',
        backgroundColor: COLORS.surfaceLight,
        borderRadius: 12,
        padding: 4,
        marginBottom: 16
    },
    toggleBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        borderRadius: 10
    },
    toggleBtnActive: { backgroundColor: COLORS.primary },
    toggleText: { color: COLORS.textSec, fontWeight: '600' },
    toggleTextActive: { color: COLORS.bg },

    // Gramm Section
    gramsSection: { marginBottom: 20 },
    sectionLabel: { color: COLORS.text, fontSize: 14, fontWeight: '600', marginBottom: 10 },
    gramsInputRow: { flexDirection: 'row', alignItems: 'center' },
    gramsInput: {
        flex: 1,
        backgroundColor: COLORS.surfaceLight,
        color: COLORS.text,
        fontSize: 32,
        fontWeight: 'bold',
        height: 70,
        borderRadius: 16,
        paddingHorizontal: 20,
        textAlign: 'center',
    },
    gramsUnit: { color: COLORS.textSec, fontSize: 24, marginLeft: 10 },
    quickPortions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
    quickPortionBtn: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: COLORS.surfaceLight,
    },
    quickPortionActive: { backgroundColor: COLORS.primary },
    quickPortionText: { color: COLORS.textSec, fontSize: 13, fontWeight: '500' },
    quickPortionTextActive: { color: COLORS.bg },

    // Nutrition Overview
    nutritionOverview: { marginTop: 10 },
    calorieRow: { alignItems: 'center', marginVertical: 20 },
    calorieCircle: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    calorieValue: { color: COLORS.bg, fontSize: 32, fontWeight: 'bold' },
    calorieUnit: { color: COLORS.bg, fontSize: 14, opacity: 0.8 },
    macrosRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20 },
    macroItem: { alignItems: 'center' },
    macroDot: { width: 10, height: 10, borderRadius: 5, marginBottom: 6 },
    macroLabel: { color: COLORS.textSec, fontSize: 12 },
    macroValue: { fontSize: 20, fontWeight: 'bold', marginTop: 2 },

    // Micros
    microsSection: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: COLORS.surfaceLight },
    microsTitle: { color: COLORS.text, fontSize: 14, fontWeight: '600', marginBottom: 12 },
    microsGrid: { gap: 12 },
    microItem: { marginBottom: 8 },
    microName: { color: COLORS.textSec, fontSize: 12, marginBottom: 4 },
    microBarBg: { height: 6, backgroundColor: COLORS.surfaceLight, borderRadius: 3, overflow: 'hidden' },
    microBarFill: { height: '100%', borderRadius: 3 },
    microValue: { color: COLORS.textSec, fontSize: 11, marginTop: 2 },

    // Base Info
    baseInfo: { marginTop: 16, padding: 12, backgroundColor: COLORS.surfaceLight, borderRadius: 10 },
    baseInfoText: { color: COLORS.textSec, fontSize: 12, textAlign: 'center' },

    // Search
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surfaceLight,
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 50,
        marginBottom: 12,
    },
    searchInput: { flex: 1, color: COLORS.text, marginLeft: 10, fontSize: 15 },

    // Food List
    foodList: { maxHeight: 400 },
    foodListItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.surfaceLight,
    },
    foodListInfo: { flex: 1 },
    foodListName: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
    foodListMacros: { color: COLORS.textSec, fontSize: 12, marginTop: 4 },
    foodListArrow: { marginLeft: 10 },

    // Empty List
    emptyList: { alignItems: 'center', paddingVertical: 40 },
    emptyListText: { color: COLORS.textSec, fontSize: 14, marginTop: 12 },
    emptyListLink: { color: COLORS.primary, fontSize: 14, fontWeight: '600', marginTop: 8 },

    // Form
    formScroll: { maxHeight: 500 },
    inputLabel: { color: COLORS.textSec, fontSize: 12, marginBottom: 6, marginTop: 12 },
    input: {
        backgroundColor: COLORS.surfaceLight,
        color: COLORS.text,
        height: 50,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 15,
    },

    // Nutrition Input Grid
    nutritionInputGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
    nutritionInputItem: { width: '48%' },
    nutritionInputLabel: { color: COLORS.text, fontSize: 12, marginBottom: 4 },
    nutritionInput: {
        backgroundColor: COLORS.surfaceLight,
        color: COLORS.text,
        height: 50,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
        borderWidth: 1,
        borderColor: COLORS.surfaceLight,
    },

    // Micros Toggle
    microsToggle: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 20,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.surfaceLight,
    },
    microsToggleText: { color: COLORS.secondary, fontWeight: '600' },

    // Micros Input Grid
    microsInputGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
    microInputItem: { width: '48%' },
    microInputLabel: { color: COLORS.textSec, fontSize: 11, marginBottom: 4 },
    microInputRow: { flexDirection: 'row', alignItems: 'center' },
    microInput: {
        flex: 1,
        backgroundColor: COLORS.surfaceLight,
        color: COLORS.text,
        height: 40,
        borderRadius: 8,
        paddingHorizontal: 12,
        fontSize: 15,
    },
    microInputUnit: { color: COLORS.textSec, fontSize: 11, marginLeft: 6, width: 30 },
});

export default FoodDetailModal;
