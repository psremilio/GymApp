import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { DETAILED_MUSCLES } from '../logic/muscleData';

// Modal zur Auswahl von Sub-Muskeln
const SubMuscleSelector = ({ visible, onClose, mainMuscle, onSelectSubMuscles, selectedSubMuscles = [] }) => {
    const [tempSelection, setTempSelection] = useState(selectedSubMuscles);

    if (!mainMuscle || !DETAILED_MUSCLES[mainMuscle]) return null;

    const muscleData = DETAILED_MUSCLES[mainMuscle];
    const subMuscles = muscleData.subMuscles || {};

    const toggleSubMuscle = (sub) => {
        if (tempSelection.includes(sub)) {
            setTempSelection(tempSelection.filter(s => s !== sub));
        } else {
            setTempSelection([...tempSelection, sub]);
        }
    };

    const selectAll = () => {
        setTempSelection(Object.keys(subMuscles));
    };

    const handleConfirm = () => {
        onSelectSubMuscles(mainMuscle, tempSelection);
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <View style={styles.modalTitleRow}>
                            <View style={[styles.muscleColorDot, { backgroundColor: muscleData.color }]} />
                            <Text style={styles.modalTitle}>{mainMuscle}</Text>
                        </View>
                        <TouchableOpacity onPress={onClose}>
                            <Feather name="x" size={24} color={COLORS.textSec} />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.subTitle}>Wähle die spezifischen Bereiche:</Text>

                    <ScrollView style={styles.subMuscleList}>
                        {Object.entries(subMuscles).map(([key, data]) => {
                            const isSelected = tempSelection.includes(key);
                            return (
                                <TouchableOpacity
                                    key={key}
                                    style={[styles.subMuscleItem, isSelected && styles.subMuscleItemSelected]}
                                    onPress={() => toggleSubMuscle(key)}
                                >
                                    <View style={[styles.subMuscleCheck, isSelected && { backgroundColor: muscleData.color }]}>
                                        {isSelected && <Feather name="check" size={14} color={COLORS.bg} />}
                                    </View>
                                    <View>
                                        <Text style={[styles.subMuscleName, isSelected && { color: COLORS.text }]}>{key}</Text>
                                        <Text style={styles.subMuscleDesc}>{data.label}</Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>

                    <View style={styles.modalActions}>
                        <TouchableOpacity style={styles.selectAllBtn} onPress={selectAll}>
                            <Text style={styles.selectAllText}>Alle auswählen</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
                            <Text style={styles.confirmBtnText}>Bestätigen ({tempSelection.length})</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

// Erweiterte Muskelauswahl mit Haupt- und Sub-Muskeln
export const DetailedMuscleSelector = ({
    selectedMuscles = {}, // Format: { mainMuscle: [subMuscle1, subMuscle2] }
    onSelectionChange,
    muscleIntensity = {},
}) => {
    const [subModalVisible, setSubModalVisible] = useState(false);
    const [selectedMainMuscle, setSelectedMainMuscle] = useState(null);

    const handleMainMusclePress = (muscle) => {
        setSelectedMainMuscle(muscle);
        setSubModalVisible(true);
    };

    const handleSubMusclesSelected = (mainMuscle, subMuscles) => {
        const newSelection = { ...selectedMuscles };
        if (subMuscles.length > 0) {
            newSelection[mainMuscle] = subMuscles;
        } else {
            delete newSelection[mainMuscle];
        }
        onSelectionChange(newSelection);
    };

    const getMainMuscleIntensity = (muscle) => {
        const subMuscles = DETAILED_MUSCLES[muscle]?.subMuscles || {};
        let totalIntensity = 0;
        let count = 0;

        Object.keys(subMuscles).forEach(sub => {
            if (muscleIntensity[sub]) {
                totalIntensity += muscleIntensity[sub];
                count++;
            }
        });

        // Auch direkte Muskelnamenintensität prüfen
        if (muscleIntensity[muscle]) {
            totalIntensity += muscleIntensity[muscle];
            count++;
        }

        return count > 0 ? totalIntensity / count : 0;
    };

    const isMainMuscleSelected = (muscle) => {
        return selectedMuscles[muscle] && selectedMuscles[muscle].length > 0;
    };

    return (
        <View style={styles.container}>
            <Text style={styles.sectionTitle}>Muskelgruppen auswählen</Text>

            <View style={styles.muscleGrid}>
                {Object.entries(DETAILED_MUSCLES).map(([muscle, data]) => {
                    const isSelected = isMainMuscleSelected(muscle);
                    const intensity = getMainMuscleIntensity(muscle);
                    const subCount = selectedMuscles[muscle]?.length || 0;
                    const totalSubCount = Object.keys(data.subMuscles || {}).length;

                    return (
                        <TouchableOpacity
                            key={muscle}
                            style={[
                                styles.muscleCard,
                                isSelected && { borderColor: data.color, borderWidth: 2 },
                                intensity > 0 && { opacity: 0.5 + intensity * 0.5 }
                            ]}
                            onPress={() => handleMainMusclePress(muscle)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.muscleCardHeader}>
                                <View style={[styles.muscleColorDot, { backgroundColor: data.color }]} />
                                <Text style={styles.muscleCardName}>{muscle}</Text>
                            </View>

                            <View style={styles.muscleCardFooter}>
                                {isSelected ? (
                                    <View style={styles.selectedBadge}>
                                        <Text style={styles.selectedBadgeText}>
                                            {subCount}/{totalSubCount}
                                        </Text>
                                    </View>
                                ) : (
                                    <Text style={styles.muscleCardSubCount}>
                                        {totalSubCount} Bereiche
                                    </Text>
                                )}
                                <Feather name="chevron-right" size={16} color={COLORS.textSec} />
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Ausgewählte Sub-Muskeln Übersicht */}
            {Object.keys(selectedMuscles).length > 0 && (
                <View style={styles.selectionSummary}>
                    <Text style={styles.selectionTitle}>Ausgewählt:</Text>
                    <View style={styles.selectedChips}>
                        {Object.entries(selectedMuscles).map(([main, subs]) =>
                            subs.map(sub => (
                                <View
                                    key={`${main}-${sub}`}
                                    style={[
                                        styles.selectedChip,
                                        { backgroundColor: `${DETAILED_MUSCLES[main]?.color}30`, borderColor: DETAILED_MUSCLES[main]?.color }
                                    ]}
                                >
                                    <Text style={styles.selectedChipText}>{sub}</Text>
                                    <TouchableOpacity
                                        onPress={() => {
                                            const newSubs = subs.filter(s => s !== sub);
                                            handleSubMusclesSelected(main, newSubs);
                                        }}
                                    >
                                        <Feather name="x" size={12} color={COLORS.textSec} />
                                    </TouchableOpacity>
                                </View>
                            ))
                        )}
                    </View>
                </View>
            )}

            {/* Sub-Muscle Modal */}
            <SubMuscleSelector
                visible={subModalVisible}
                onClose={() => setSubModalVisible(false)}
                mainMuscle={selectedMainMuscle}
                selectedSubMuscles={selectedMuscles[selectedMainMuscle] || []}
                onSelectSubMuscles={handleSubMusclesSelected}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingVertical: 16,
    },
    sectionTitle: {
        color: COLORS.text,
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    muscleGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    muscleCard: {
        width: '48%',
        backgroundColor: COLORS.surfaceLight,
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: COLORS.surfaceLight,
    },
    muscleCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    muscleColorDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 8,
    },
    muscleCardName: {
        color: COLORS.text,
        fontSize: 14,
        fontWeight: '600',
        flex: 1,
    },
    muscleCardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    muscleCardSubCount: {
        color: COLORS.textSec,
        fontSize: 11,
    },
    selectedBadge: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
    },
    selectedBadgeText: {
        color: COLORS.bg,
        fontSize: 11,
        fontWeight: '600',
    },
    selectionSummary: {
        marginTop: 20,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: COLORS.surfaceLight,
    },
    selectionTitle: {
        color: COLORS.textSec,
        fontSize: 12,
        marginBottom: 10,
    },
    selectedChips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    selectedChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
    },
    selectedChipText: {
        color: COLORS.text,
        fontSize: 12,
    },

    // Modal
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.9)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: COLORS.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    modalTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    modalTitle: {
        color: COLORS.text,
        fontSize: 20,
        fontWeight: 'bold',
        marginLeft: 10,
    },
    subTitle: {
        color: COLORS.textSec,
        fontSize: 14,
        marginBottom: 16,
    },
    subMuscleList: {
        maxHeight: 300,
    },
    subMuscleItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        backgroundColor: COLORS.surfaceLight,
        borderRadius: 12,
        marginBottom: 8,
    },
    subMuscleItemSelected: {
        backgroundColor: COLORS.bg,
        borderWidth: 1,
        borderColor: COLORS.primary,
    },
    subMuscleCheck: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: COLORS.textSec,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    subMuscleName: {
        color: COLORS.textSec,
        fontSize: 15,
        fontWeight: '600',
    },
    subMuscleDesc: {
        color: COLORS.textSec,
        fontSize: 11,
        marginTop: 2,
    },
    modalActions: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 20,
    },
    selectAllBtn: {
        flex: 1,
        backgroundColor: COLORS.surfaceLight,
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    selectAllText: {
        color: COLORS.text,
        fontWeight: '600',
    },
    confirmBtn: {
        flex: 2,
        backgroundColor: COLORS.primary,
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    confirmBtnText: {
        color: COLORS.bg,
        fontWeight: 'bold',
        fontSize: 15,
    },
});

export default DetailedMuscleSelector;
