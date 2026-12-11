import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

// Préférence enregistrée sur le téléphone (propre à l'appareil, pas au compte)
const LOCK_KEY = 'hevent_biometric_lock';

export const loadBiometricLock = () => SecureStore.getItemAsync(LOCK_KEY).then((value) => value === 'true');

export const saveBiometricLock = (enabled) => SecureStore.setItemAsync(LOCK_KEY, String(enabled));

// Le téléphone a un capteur (empreinte, visage) et au moins une empreinte ou un visage enregistré
export async function isBiometricAvailable() {
    try {
        return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
    } catch {
        return false;
    }
}

// true si l'utilisateur s'est authentifié, false s'il a annulé ou échoué
export async function authenticate(promptMessage) {
    const result = await LocalAuthentication.authenticateAsync({
        promptMessage,
        cancelLabel: 'Annuler',
        fallbackLabel: 'Utiliser le code',
    });
    return result.success;
}
