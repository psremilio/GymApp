import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
    USER: '@gym_app_user',
    NUTRITION_HISTORY: '@gym_app_nutrition_history',
    FOOD_LOG: '@gym_app_food_log',
    WORKOUT_HISTORY: '@gym_app_workout_history',
    PRS: '@gym_app_prs',
    FOOD_DB: '@gym_app_food_db',
    TRAINING_PLAN: '@gym_app_training_plan',
    MUSCLE_INTENSITY: '@gym_app_muscle_intensity',
};

export class Storage {
    // Generische Methoden
    static async get(key) {
        try {
            const value = await AsyncStorage.getItem(key);
            return value ? JSON.parse(value) : null;
        } catch (e) {
            console.warn('Storage.get error:', e);
            return null;
        }
    }

    static async set(key, value) {
        try {
            await AsyncStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.warn('Storage.set error:', e);
            return false;
        }
    }

    static async remove(key) {
        try {
            await AsyncStorage.removeItem(key);
            return true;
        } catch (e) {
            console.warn('Storage.remove error:', e);
            return false;
        }
    }

    // User
    static async getUser() {
        return await this.get(STORAGE_KEYS.USER);
    }

    static async saveUser(user) {
        return await this.set(STORAGE_KEYS.USER, user);
    }

    // Nutrition History
    static async getNutritionHistory() {
        return (await this.get(STORAGE_KEYS.NUTRITION_HISTORY)) || {};
    }

    static async saveNutritionHistory(history) {
        return await this.set(STORAGE_KEYS.NUTRITION_HISTORY, history);
    }

    // Food Log (heutiger Tag)
    static async getFoodLog() {
        return (await this.get(STORAGE_KEYS.FOOD_LOG)) || [];
    }

    static async saveFoodLog(log) {
        return await this.set(STORAGE_KEYS.FOOD_LOG, log);
    }

    // Workout History
    static async getWorkoutHistory() {
        return (await this.get(STORAGE_KEYS.WORKOUT_HISTORY)) || [];
    }

    static async saveWorkoutHistory(history) {
        return await this.set(STORAGE_KEYS.WORKOUT_HISTORY, history);
    }

    // PRs
    static async getPRs() {
        return (await this.get(STORAGE_KEYS.PRS)) || {};
    }

    static async savePRs(prs) {
        return await this.set(STORAGE_KEYS.PRS, prs);
    }

    // Custom Food Database
    static async getCustomFoods() {
        return (await this.get(STORAGE_KEYS.FOOD_DB)) || [];
    }

    static async saveCustomFoods(foods) {
        return await this.set(STORAGE_KEYS.FOOD_DB, foods);
    }

    // Training Plan
    static async getTrainingPlan() {
        return await this.get(STORAGE_KEYS.TRAINING_PLAN);
    }

    static async saveTrainingPlan(plan) {
        return await this.set(STORAGE_KEYS.TRAINING_PLAN, plan);
    }

    // Muscle Intensity
    static async getMuscleIntensity() {
        return (await this.get(STORAGE_KEYS.MUSCLE_INTENSITY)) || {};
    }

    static async saveMuscleIntensity(intensity) {
        return await this.set(STORAGE_KEYS.MUSCLE_INTENSITY, intensity);
    }

    // Lade alle Daten für den Initial State
    static async loadAllData() {
        try {
            const [
                user,
                nutritionHistory,
                foodLog,
                workoutHistory,
                prs,
                customFoods,
                trainingPlan,
                muscleIntensity,
            ] = await Promise.all([
                this.getUser(),
                this.getNutritionHistory(),
                this.getFoodLog(),
                this.getWorkoutHistory(),
                this.getPRs(),
                this.getCustomFoods(),
                this.getTrainingPlan(),
                this.getMuscleIntensity(),
            ]);

            return {
                user,
                nutritionHistory,
                foodLog,
                history: workoutHistory,
                prs,
                customFoods,
                trainingPlan,
                muscleIntensity,
            };
        } catch (e) {
            console.warn('Storage.loadAllData error:', e);
            return null;
        }
    }

    // Lösche alle Daten (für Reset/Logout)
    static async clearAll() {
        try {
            await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
            return true;
        } catch (e) {
            console.warn('Storage.clearAll error:', e);
            return false;
        }
    }
}

export default Storage;
