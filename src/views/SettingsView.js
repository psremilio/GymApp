import React, { useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    TextInput,
    Modal,
    Alert,
    Switch,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS } from '../logic/theme';
import { calculateBMR, calculateTDEE } from '../logic/helpers';
import { FITNESS_GOALS, calculateMicroGoals } from '../logic/muscleData';
import Card from '../components/Card';
import Button from '../components/Button';
import Storage from '../services/Storage';

// Einzelne Setting-Row
const SettingRow = ({ icon, label, value, onPress, showArrow = true, color = COLORS.text }) => (
    <TouchableOpacity style={styles.settingRow} onPress={onPress} activeOpacity={onPress ? 0.7 : 1}>
        <View style={styles.settingLeft}>
            <View style={[styles.settingIcon, { backgroundColor: `${color}15` }]}>
                <MaterialCommunityIcons name={icon} size={20} color={color} />
            </View>
            <Text style={styles.settingLabel}>{label}</Text>
        </View>
        <View style={styles.settingRight}>
            {value && <Text style={styles.settingValue}>{value}</Text>}
            {showArrow && onPress && <Feather name="chevron-right" size={20} color={COLORS.textSec} />}
        </View>
    </TouchableOpacity>
);

// Profil-Bearbeiten Modal
const EditProfileModal = ({ visible, onClose, user, onSave }) => {
    const [name, setName] = useState(user.name);
    const [weight, setWeight] = useState(String(user.weight));
    const [height, setHeight] = useState(String(user.height));
    const [age, setAge] = useState(String(user.age));
    const [gender, setGender] = useState(user.gender || 'male');
    const [activityLevel, setActivityLevel] = useState(user.activityLevel || 'moderat');

    const ACTIVITY_LEVELS = [
        { key: 'sedentär', label: 'Sedentär', desc: 'Wenig bis keine Bewegung' },
        { key: 'leicht', label: 'Leicht aktiv', desc: '1-3x Training/Woche' },
        { key: 'moderat', label: 'Moderat aktiv', desc: '3-5x Training/Woche' },
        { key: 'aktiv', label: 'Sehr aktiv', desc: '6-7x Training/Woche' },
        { key: 'sehr aktiv', label: 'Extrem aktiv', desc: 'Intensives Training täglich' },
    ];

    const handleSave = () => {
        if (!name.trim()) {
            Alert.alert('Fehler', 'Bitte gib deinen Namen ein.');
            return;
        }
        onSave({
            name: name.trim(),
            weight: parseFloat(weight) || 80,
            height: parseFloat(height) || 180,
            age: parseInt(age) || 25,
            gender,
            activityLevel,
        });
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Profil bearbeiten</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Feather name="x" size={24} color={COLORS.textSec} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <Text style={styles.inputLabel}>Name</Text>
                        <TextInput
                            style={styles.input}
                            value={name}
                            onChangeText={setName}
                            placeholder="Dein Name"
                            placeholderTextColor={COLORS.textSec}
                        />

                        <View style={styles.inputRow}>
                            <View style={styles.inputHalf}>
                                <Text style={styles.inputLabel}>Gewicht (kg)</Text>
                                <TextInput
                                    style={styles.input}
                                    value={weight}
                                    onChangeText={setWeight}
                                    keyboardType="numeric"
                                    placeholder="80"
                                    placeholderTextColor={COLORS.textSec}
                                />
                            </View>
                            <View style={styles.inputHalf}>
                                <Text style={styles.inputLabel}>Größe (cm)</Text>
                                <TextInput
                                    style={styles.input}
                                    value={height}
                                    onChangeText={setHeight}
                                    keyboardType="numeric"
                                    placeholder="180"
                                    placeholderTextColor={COLORS.textSec}
                                />
                            </View>
                        </View>

                        <View style={styles.inputRow}>
                            <View style={styles.inputHalf}>
                                <Text style={styles.inputLabel}>Alter</Text>
                                <TextInput
                                    style={styles.input}
                                    value={age}
                                    onChangeText={setAge}
                                    keyboardType="numeric"
                                    placeholder="25"
                                    placeholderTextColor={COLORS.textSec}
                                />
                            </View>
                            <View style={styles.inputHalf}>
                                <Text style={styles.inputLabel}>Geschlecht</Text>
                                <View style={styles.genderRow}>
                                    <TouchableOpacity
                                        style={[styles.genderBtn, gender === 'male' && styles.genderBtnActive]}
                                        onPress={() => setGender('male')}
                                    >
                                        <MaterialCommunityIcons
                                            name="gender-male"
                                            size={20}
                                            color={gender === 'male' ? COLORS.bg : COLORS.textSec}
                                        />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.genderBtn, gender === 'female' && styles.genderBtnActive]}
                                        onPress={() => setGender('female')}
                                    >
                                        <MaterialCommunityIcons
                                            name="gender-female"
                                            size={20}
                                            color={gender === 'female' ? COLORS.bg : COLORS.textSec}
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        <Text style={styles.inputLabel}>Aktivitätslevel</Text>
                        {ACTIVITY_LEVELS.map(level => (
                            <TouchableOpacity
                                key={level.key}
                                style={[styles.activityOption, activityLevel === level.key && styles.activityOptionActive]}
                                onPress={() => setActivityLevel(level.key)}
                            >
                                <View>
                                    <Text style={[styles.activityLabel, activityLevel === level.key && styles.activityLabelActive]}>
                                        {level.label}
                                    </Text>
                                    <Text style={styles.activityDesc}>{level.desc}</Text>
                                </View>
                                {activityLevel === level.key && (
                                    <Feather name="check" size={20} color={COLORS.primary} />
                                )}
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    <Button label="Speichern" onPress={handleSave} style={{ marginTop: 20 }} />
                </View>
            </View>
        </Modal>
    );
};

// Ziele-Bearbeiten Modal
const EditGoalsModal = ({ visible, onClose, goals, onSave }) => {
    const [kcal, setKcal] = useState(String(goals.kcal));
    const [protein, setProtein] = useState(String(goals.p));
    const [carbs, setCarbs] = useState(String(goals.c));
    const [fat, setFat] = useState(String(goals.f));

    const handleSave = () => {
        onSave({
            kcal: parseInt(kcal) || 2000,
            p: parseInt(protein) || 150,
            c: parseInt(carbs) || 250,
            f: parseInt(fat) || 70,
        });
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Ziele bearbeiten</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Feather name="x" size={24} color={COLORS.textSec} />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.inputLabel}>Tägliche Kalorien (kcal)</Text>
                    <TextInput
                        style={styles.input}
                        value={kcal}
                        onChangeText={setKcal}
                        keyboardType="numeric"
                        placeholder="2500"
                        placeholderTextColor={COLORS.textSec}
                    />

                    <Text style={styles.sectionTitle}>Makronährstoffe (g/Tag)</Text>

                    <View style={styles.inputRow}>
                        <View style={styles.inputThird}>
                            <Text style={styles.inputLabel}>Protein</Text>
                            <TextInput
                                style={[styles.input, { borderColor: COLORS.chart.p }]}
                                value={protein}
                                onChangeText={setProtein}
                                keyboardType="numeric"
                                placeholder="150"
                                placeholderTextColor={COLORS.textSec}
                            />
                        </View>
                        <View style={styles.inputThird}>
                            <Text style={styles.inputLabel}>Carbs</Text>
                            <TextInput
                                style={[styles.input, { borderColor: COLORS.chart.c }]}
                                value={carbs}
                                onChangeText={setCarbs}
                                keyboardType="numeric"
                                placeholder="250"
                                placeholderTextColor={COLORS.textSec}
                            />
                        </View>
                        <View style={styles.inputThird}>
                            <Text style={styles.inputLabel}>Fett</Text>
                            <TextInput
                                style={[styles.input, { borderColor: COLORS.chart.f }]}
                                value={fat}
                                onChangeText={setFat}
                                keyboardType="numeric"
                                placeholder="70"
                                placeholderTextColor={COLORS.textSec}
                            />
                        </View>
                    </View>

                    <View style={styles.macroSummary}>
                        <Text style={styles.macroSummaryText}>
                            Berechnet: {parseInt(protein || 0) * 4 + parseInt(carbs || 0) * 4 + parseInt(fat || 0) * 9} kcal
                        </Text>
                    </View>

                    <Button label="Speichern" onPress={handleSave} style={{ marginTop: 20 }} />
                </View>
            </View>
        </Modal>
    );
};

// NEUES Auto-Berechnung Modal mit Fitness-Zielen
const AutoCalculateModal = ({ visible, onClose, user, onSave }) => {
    const [weight, setWeight] = useState(String(user.weight || 80));
    const [height, setHeight] = useState(String(user.height || 180));
    const [age, setAge] = useState(String(user.age || 25));
    const [gender, setGender] = useState(user.gender || 'male');
    const [activityLevel, setActivityLevel] = useState(user.activityLevel || 'moderat');
    const [selectedGoal, setSelectedGoal] = useState('Stabil');

    const ACTIVITY_LEVELS = [
        { key: 'sedentär', label: 'Sedentär', multiplier: 1.2 },
        { key: 'leicht', label: 'Leicht aktiv', multiplier: 1.375 },
        { key: 'moderat', label: 'Moderat', multiplier: 1.55 },
        { key: 'aktiv', label: 'Sehr aktiv', multiplier: 1.725 },
        { key: 'sehr aktiv', label: 'Extrem aktiv', multiplier: 1.9 },
    ];

    // BMR und TDEE berechnen
    const bmr = calculateBMR(
        parseFloat(weight) || 80,
        parseFloat(height) || 180,
        parseInt(age) || 25,
        gender
    );
    const tdee = calculateTDEE(bmr, activityLevel);

    // Ziel-Kalorien berechnen
    const goalData = FITNESS_GOALS[selectedGoal] || FITNESS_GOALS['Stabil'];
    const targetKcal = Math.round(tdee * goalData.calorieMultiplier);
    const targetMacros = {
        p: Math.round((targetKcal * goalData.macros.p) / 4),
        c: Math.round((targetKcal * goalData.macros.c) / 4),
        f: Math.round((targetKcal * goalData.macros.f) / 9),
    };

    const handleApply = () => {
        // Berechne auch Mikronährstoff-Ziele
        const microGoals = calculateMicroGoals({
            weight: parseFloat(weight) || 80,
            age: parseInt(age) || 25,
            gender,
            activityLevel,
        });

        onSave({
            profile: {
                weight: parseFloat(weight) || 80,
                height: parseFloat(height) || 180,
                age: parseInt(age) || 25,
                gender,
                activityLevel,
                fitnessGoal: selectedGoal,
            },
            goals: {
                kcal: targetKcal,
                p: targetMacros.p,
                c: targetMacros.c,
                f: targetMacros.f,
                ...microGoals,
            },
        });
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Ziele berechnen</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Feather name="x" size={24} color={COLORS.textSec} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 500 }}>
                        {/* Körperdaten */}
                        <Text style={styles.autoCalcSection}>Deine Daten</Text>

                        <View style={styles.inputRow}>
                            <View style={styles.inputThird}>
                                <Text style={styles.inputLabel}>Gewicht (kg)</Text>
                                <TextInput
                                    style={styles.input}
                                    value={weight}
                                    onChangeText={setWeight}
                                    keyboardType="numeric"
                                />
                            </View>
                            <View style={styles.inputThird}>
                                <Text style={styles.inputLabel}>Größe (cm)</Text>
                                <TextInput
                                    style={styles.input}
                                    value={height}
                                    onChangeText={setHeight}
                                    keyboardType="numeric"
                                />
                            </View>
                            <View style={styles.inputThird}>
                                <Text style={styles.inputLabel}>Alter</Text>
                                <TextInput
                                    style={styles.input}
                                    value={age}
                                    onChangeText={setAge}
                                    keyboardType="numeric"
                                />
                            </View>
                        </View>

                        {/* Geschlecht */}
                        <Text style={styles.inputLabel}>Geschlecht</Text>
                        <View style={styles.genderRow}>
                            <TouchableOpacity
                                style={[styles.genderBtn, gender === 'male' && styles.genderBtnActive, { flex: 1 }]}
                                onPress={() => setGender('male')}
                            >
                                <MaterialCommunityIcons
                                    name="gender-male"
                                    size={24}
                                    color={gender === 'male' ? COLORS.bg : COLORS.textSec}
                                />
                                <Text style={[styles.genderText, gender === 'male' && { color: COLORS.bg }]}>
                                    Männlich
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.genderBtn, gender === 'female' && styles.genderBtnActive, { flex: 1 }]}
                                onPress={() => setGender('female')}
                            >
                                <MaterialCommunityIcons
                                    name="gender-female"
                                    size={24}
                                    color={gender === 'female' ? COLORS.bg : COLORS.textSec}
                                />
                                <Text style={[styles.genderText, gender === 'female' && { color: COLORS.bg }]}>
                                    Weiblich
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Aktivitätslevel */}
                        <Text style={styles.autoCalcSection}>Aktivitätslevel</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={styles.activityChips}>
                                {ACTIVITY_LEVELS.map(level => (
                                    <TouchableOpacity
                                        key={level.key}
                                        style={[
                                            styles.activityChip,
                                            activityLevel === level.key && styles.activityChipActive
                                        ]}
                                        onPress={() => setActivityLevel(level.key)}
                                    >
                                        <Text style={[
                                            styles.activityChipText,
                                            activityLevel === level.key && styles.activityChipTextActive
                                        ]}>
                                            {level.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </ScrollView>

                        {/* Fitness-Ziel */}
                        <Text style={styles.autoCalcSection}>Dein Ziel</Text>
                        {Object.entries(FITNESS_GOALS).map(([key, goal]) => {
                            const isSelected = selectedGoal === key;
                            const isGain = goal.calorieMultiplier > 1;
                            const isLoss = goal.calorieMultiplier < 1;
                            const iconName = isGain ? 'trending-up' : isLoss ? 'trending-down' : 'minus';
                            const iconColor = isGain ? COLORS.primary : isLoss ? COLORS.danger : COLORS.success;

                            return (
                                <TouchableOpacity
                                    key={key}
                                    style={[styles.goalOption, isSelected && styles.goalOptionActive]}
                                    onPress={() => setSelectedGoal(key)}
                                >
                                    <View style={styles.goalOptionLeft}>
                                        <View style={[styles.goalIcon, { backgroundColor: `${iconColor}20` }]}>
                                            <Feather name={iconName} size={18} color={iconColor} />
                                        </View>
                                        <View>
                                            <Text style={[styles.goalOptionLabel, isSelected && { color: COLORS.primary }]}>
                                                {goal.label}
                                            </Text>
                                            <Text style={styles.goalOptionDesc}>{goal.description}</Text>
                                        </View>
                                    </View>
                                    {isSelected && <Feather name="check-circle" size={22} color={COLORS.primary} />}
                                </TouchableOpacity>
                            );
                        })}

                        {/* Vorschau */}
                        <View style={styles.previewCard}>
                            <Text style={styles.previewTitle}>Berechnete Ziele</Text>

                            <View style={styles.previewRow}>
                                <View style={styles.previewItem}>
                                    <Text style={styles.previewLabel}>BMR</Text>
                                    <Text style={styles.previewValue}>{bmr}</Text>
                                </View>
                                <View style={styles.previewItem}>
                                    <Text style={styles.previewLabel}>TDEE</Text>
                                    <Text style={styles.previewValue}>{tdee}</Text>
                                </View>
                                <View style={styles.previewItem}>
                                    <Text style={styles.previewLabel}>Ziel-kcal</Text>
                                    <Text style={[styles.previewValue, { color: COLORS.primary }]}>{targetKcal}</Text>
                                </View>
                            </View>

                            <View style={styles.previewMacros}>
                                <View style={styles.previewMacro}>
                                    <Text style={[styles.previewMacroValue, { color: COLORS.chart.p }]}>
                                        {targetMacros.p}g
                                    </Text>
                                    <Text style={styles.previewMacroLabel}>Protein</Text>
                                </View>
                                <View style={styles.previewMacro}>
                                    <Text style={[styles.previewMacroValue, { color: COLORS.chart.c }]}>
                                        {targetMacros.c}g
                                    </Text>
                                    <Text style={styles.previewMacroLabel}>Carbs</Text>
                                </View>
                                <View style={styles.previewMacro}>
                                    <Text style={[styles.previewMacroValue, { color: COLORS.chart.f }]}>
                                        {targetMacros.f}g
                                    </Text>
                                    <Text style={styles.previewMacroLabel}>Fett</Text>
                                </View>
                            </View>
                        </View>
                    </ScrollView>

                    <Button label="Übernehmen" onPress={handleApply} style={{ marginTop: 16 }} />
                </View>
            </View>
        </Modal>
    );
};

// Hauptkomponente
const SettingsView = ({ state, dispatch }) => {
    const [profileModalOpen, setProfileModalOpen] = useState(false);
    const [goalsModalOpen, setGoalsModalOpen] = useState(false);
    const [autoCalcModalOpen, setAutoCalcModalOpen] = useState(false);

    const { user } = state;

    // BMR und TDEE berechnen
    const bmr = calculateBMR(user.weight, user.height, user.age, user.gender || 'male');
    const tdee = calculateTDEE(bmr, user.activityLevel || 'moderat');

    const handleUpdateProfile = (profileData) => {
        dispatch({ type: 'UPDATE_USER_PROFILE', payload: profileData });
    };

    const handleUpdateGoals = (goalsData) => {
        dispatch({ type: 'UPDATE_GOALS', payload: goalsData });
    };

    const handleResetData = () => {
        Alert.alert(
            'Alle Daten löschen?',
            'Bist du sicher, dass du alle App-Daten löschen möchtest? Diese Aktion kann nicht rückgängig gemacht werden.',
            [
                { text: 'Abbrechen', style: 'cancel' },
                {
                    text: 'Löschen',
                    style: 'destructive',
                    onPress: async () => {
                        await Storage.clearAll();
                        dispatch({ type: 'RESET_ALL_DATA' });
                        Alert.alert('Erfolg', 'Alle Daten wurden gelöscht.');
                    }
                }
            ]
        );
    };

    const handleAutoCalculateResult = ({ profile, goals }) => {
        // Profil aktualisieren
        dispatch({ type: 'UPDATE_USER_PROFILE', payload: profile });
        // Ziele aktualisieren
        dispatch({ type: 'UPDATE_GOALS', payload: goals });
        Alert.alert('Erfolg', 'Deine Ziele wurden basierend auf deinem Fitness-Ziel berechnet!');
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.screenTitle}>Einstellungen</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

                {/* Profil Card */}
                <Card style={styles.profileCard}>
                    <View style={styles.profileHeader}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
                        </View>
                        <View style={styles.profileInfo}>
                            <Text style={styles.profileName}>{user.name}</Text>
                            <Text style={styles.profileStats}>
                                {user.weight}kg • {user.height}cm • {user.age} Jahre
                            </Text>
                        </View>
                        <TouchableOpacity onPress={() => setProfileModalOpen(true)}>
                            <Feather name="edit-2" size={20} color={COLORS.primary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.tdeeRow}>
                        <View style={styles.tdeeItem}>
                            <Text style={styles.tdeeValue}>{bmr}</Text>
                            <Text style={styles.tdeeLabel}>BMR</Text>
                        </View>
                        <View style={styles.tdeeDivider} />
                        <View style={styles.tdeeItem}>
                            <Text style={styles.tdeeValue}>{tdee}</Text>
                            <Text style={styles.tdeeLabel}>TDEE</Text>
                        </View>
                        <View style={styles.tdeeDivider} />
                        <View style={styles.tdeeItem}>
                            <Text style={styles.tdeeValue}>{user.activityLevel || 'moderat'}</Text>
                            <Text style={styles.tdeeLabel}>Aktivität</Text>
                        </View>
                    </View>
                </Card>

                {/* Ziele Section */}
                <Text style={styles.sectionHeader}>Tagesziele</Text>
                <Card>
                    <View style={styles.goalsGrid}>
                        <View style={styles.goalItem}>
                            <Text style={styles.goalValue}>{user.goals.kcal}</Text>
                            <Text style={styles.goalLabel}>Kalorien</Text>
                        </View>
                        <View style={styles.goalItem}>
                            <Text style={[styles.goalValue, { color: COLORS.chart.p }]}>{user.goals.p}g</Text>
                            <Text style={styles.goalLabel}>Protein</Text>
                        </View>
                        <View style={styles.goalItem}>
                            <Text style={[styles.goalValue, { color: COLORS.chart.c }]}>{user.goals.c}g</Text>
                            <Text style={styles.goalLabel}>Carbs</Text>
                        </View>
                        <View style={styles.goalItem}>
                            <Text style={[styles.goalValue, { color: COLORS.chart.f }]}>{user.goals.f}g</Text>
                            <Text style={styles.goalLabel}>Fett</Text>
                        </View>
                    </View>

                    <View style={styles.goalsButtons}>
                        <TouchableOpacity style={styles.goalButton} onPress={() => setGoalsModalOpen(true)}>
                            <Feather name="edit-2" size={16} color={COLORS.primary} />
                            <Text style={styles.goalButtonText}>Bearbeiten</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.goalButton} onPress={() => setAutoCalcModalOpen(true)}>
                            <Feather name="zap" size={16} color={COLORS.secondary} />
                            <Text style={[styles.goalButtonText, { color: COLORS.secondary }]}>Auto-Berechnung</Text>
                        </TouchableOpacity>
                    </View>
                </Card>

                {/* Allgemeine Einstellungen */}
                <Text style={styles.sectionHeader}>Allgemein</Text>
                <Card style={styles.settingsCard}>
                    <SettingRow
                        icon="bell-outline"
                        label="Benachrichtigungen"
                        value="An"
                        color={COLORS.secondary}
                        onPress={() => Alert.alert('Info', 'Benachrichtigungseinstellungen kommen bald!')}
                    />
                    <SettingRow
                        icon="theme-light-dark"
                        label="Design"
                        value="Dunkel"
                        color={COLORS.accent}
                        onPress={() => Alert.alert('Info', 'Derzeit nur Dark Mode verfügbar.')}
                    />
                    <SettingRow
                        icon="translate"
                        label="Sprache"
                        value="Deutsch"
                        color={COLORS.success}
                        onPress={() => Alert.alert('Info', 'Weitere Sprachen kommen bald!')}
                    />
                </Card>

                {/* Daten */}
                <Text style={styles.sectionHeader}>Daten</Text>
                <Card style={styles.settingsCard}>
                    <SettingRow
                        icon="database-export"
                        label="Daten exportieren"
                        color={COLORS.primary}
                        onPress={() => Alert.alert('Info', 'Export-Funktion kommt bald!')}
                    />
                    <SettingRow
                        icon="database-import"
                        label="Daten importieren"
                        color={COLORS.secondary}
                        onPress={() => Alert.alert('Info', 'Import-Funktion kommt bald!')}
                    />
                    <SettingRow
                        icon="delete-forever"
                        label="Alle Daten löschen"
                        color={COLORS.danger}
                        onPress={handleResetData}
                    />
                </Card>

                {/* Info */}
                <Text style={styles.sectionHeader}>Info</Text>
                <Card style={styles.settingsCard}>
                    <SettingRow
                        icon="information-outline"
                        label="Über die App"
                        value="v1.0.0"
                        color={COLORS.textSec}
                        onPress={() => Alert.alert('GymApp', 'Version 1.0.0\n\nDeine persönliche Fitness- und Ernährungs-App.')}
                    />
                    <SettingRow
                        icon="file-document-outline"
                        label="Datenschutz"
                        color={COLORS.textSec}
                        onPress={() => Alert.alert('Datenschutz', 'Alle deine Daten werden nur lokal auf deinem Gerät gespeichert.')}
                    />
                </Card>

            </ScrollView>

            {/* Modals */}
            <EditProfileModal
                visible={profileModalOpen}
                onClose={() => setProfileModalOpen(false)}
                user={user}
                onSave={handleUpdateProfile}
            />

            <EditGoalsModal
                visible={goalsModalOpen}
                onClose={() => setGoalsModalOpen(false)}
                goals={user.goals}
                onSave={handleUpdateGoals}
            />

            <AutoCalculateModal
                visible={autoCalcModalOpen}
                onClose={() => setAutoCalcModalOpen(false)}
                user={user}
                onSave={handleAutoCalculateResult}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.bg, padding: 20 },
    header: { marginBottom: 20 },
    screenTitle: { color: COLORS.text, fontSize: 28, fontWeight: 'bold' },

    // Profile Card
    profileCard: { marginBottom: 8 },
    profileHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { color: COLORS.bg, fontSize: 24, fontWeight: 'bold' },
    profileInfo: { flex: 1, marginLeft: 16 },
    profileName: { color: COLORS.text, fontSize: 20, fontWeight: 'bold' },
    profileStats: { color: COLORS.textSec, fontSize: 14, marginTop: 2 },

    tdeeRow: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 16, borderTopWidth: 1, borderTopColor: COLORS.surfaceLight },
    tdeeItem: { alignItems: 'center' },
    tdeeValue: { color: COLORS.primary, fontSize: 18, fontWeight: 'bold' },
    tdeeLabel: { color: COLORS.textSec, fontSize: 11, marginTop: 2 },
    tdeeDivider: { width: 1, backgroundColor: COLORS.surfaceLight },

    // Section Header
    sectionHeader: { color: COLORS.text, fontSize: 16, fontWeight: '600', marginTop: 24, marginBottom: 12 },
    sectionTitle: { color: COLORS.text, fontSize: 14, fontWeight: '600', marginTop: 16, marginBottom: 8 },

    // Goals
    goalsGrid: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
    goalItem: { alignItems: 'center' },
    goalValue: { color: COLORS.text, fontSize: 22, fontWeight: 'bold' },
    goalLabel: { color: COLORS.textSec, fontSize: 11, marginTop: 2 },
    goalsButtons: { flexDirection: 'row', justifyContent: 'center', gap: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.surfaceLight },
    goalButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    goalButtonText: { color: COLORS.primary, fontWeight: '600', fontSize: 13 },

    // Settings
    settingsCard: { paddingVertical: 4 },
    settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
    settingLeft: { flexDirection: 'row', alignItems: 'center' },
    settingIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    settingLabel: { color: COLORS.text, fontSize: 15 },
    settingRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    settingValue: { color: COLORS.textSec, fontSize: 14 },

    // Modal
    modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: COLORS.surface, padding: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { color: COLORS.text, fontSize: 20, fontWeight: 'bold' },

    // Inputs
    inputLabel: { color: COLORS.textSec, fontSize: 12, marginBottom: 6, marginTop: 12 },
    input: {
        backgroundColor: COLORS.surfaceLight,
        color: COLORS.text,
        height: 50,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 15,
        borderWidth: 1,
        borderColor: COLORS.surfaceLight,
    },
    inputRow: { flexDirection: 'row', gap: 12 },
    inputHalf: { flex: 1 },
    inputThird: { flex: 1 },

    // Gender
    genderRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
    genderBtn: {
        flex: 1,
        height: 50,
        borderRadius: 12,
        backgroundColor: COLORS.surfaceLight,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: COLORS.surfaceLight,
    },
    genderBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },

    // Activity
    activityOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 14,
        borderRadius: 12,
        backgroundColor: COLORS.surfaceLight,
        marginBottom: 8,
    },
    activityOptionActive: { borderWidth: 1, borderColor: COLORS.primary },
    activityLabel: { color: COLORS.text, fontSize: 14, fontWeight: '500' },
    activityLabelActive: { color: COLORS.primary },
    activityDesc: { color: COLORS.textSec, fontSize: 12, marginTop: 2 },

    // Macro Summary
    macroSummary: { alignItems: 'center', marginTop: 12, padding: 12, backgroundColor: COLORS.surfaceLight, borderRadius: 10 },
    macroSummaryText: { color: COLORS.textSec, fontSize: 13 },

    // Auto Calculate Modal
    autoCalcSection: { color: COLORS.text, fontSize: 14, fontWeight: '600', marginTop: 20, marginBottom: 10 },
    genderText: { color: COLORS.textSec, fontSize: 12, marginTop: 4 },
    activityChips: { flexDirection: 'row', gap: 8 },
    activityChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: COLORS.surfaceLight,
        borderWidth: 1,
        borderColor: COLORS.surfaceLight,
    },
    activityChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    activityChipText: { color: COLORS.textSec, fontSize: 13, fontWeight: '500' },
    activityChipTextActive: { color: COLORS.bg },
    goalOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 14,
        borderRadius: 12,
        backgroundColor: COLORS.surfaceLight,
        marginBottom: 8,
    },
    goalOptionActive: { borderWidth: 2, borderColor: COLORS.primary },
    goalOptionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    goalIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    goalOptionLabel: { color: COLORS.text, fontSize: 15, fontWeight: '600' },
    goalOptionDesc: { color: COLORS.textSec, fontSize: 12, marginTop: 2 },
    previewCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 16,
        marginTop: 20,
        borderWidth: 1,
        borderColor: COLORS.primary,
    },
    previewTitle: { color: COLORS.primary, fontSize: 14, fontWeight: '600', textAlign: 'center', marginBottom: 12 },
    previewRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
    previewItem: { alignItems: 'center' },
    previewLabel: { color: COLORS.textSec, fontSize: 11 },
    previewValue: { color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginTop: 2 },
    previewMacros: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.surfaceLight },
    previewMacro: { alignItems: 'center' },
    previewMacroValue: { fontSize: 20, fontWeight: 'bold' },
    previewMacroLabel: { color: COLORS.textSec, fontSize: 11, marginTop: 2 },
});

export default SettingsView;
