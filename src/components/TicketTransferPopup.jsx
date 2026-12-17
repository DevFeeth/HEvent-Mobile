import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Field from './Field';
import { COLORS } from '../constants/colors';
import { AUTH_LIMITS, validateEmail } from '../utils/validators/authValidators';

// Popup de saisie de l'e-mail du destinataire d'un billet (même style que ConfirmPopup).
// L'écran lui donne key={ticket.id} : le champ repart vide à chaque billet
export default function TicketTransferPopup({ ticket, onConfirm, onCancel }) {
    const [email, setEmail] = useState('');
    const [error, setError] = useState(null);

    const submit = () => {
        const message = validateEmail(email);
        setError(message);
        if (!message) onConfirm(email.trim().toLowerCase());
    };

    return (
        <Modal visible={!!ticket} transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
            <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <View style={styles.card}>
                    <View style={styles.iconBox}>
                        <Ionicons name="swap-horizontal-outline" size={26} color={COLORS.navy} />
                    </View>
                    <Text style={styles.title}>Transférer le billet</Text>
                    <Text style={styles.message}>
                        {ticket?.ticket_type.event.name} : le billet sera envoyé sur le compte de cette personne et ne
                        sera plus dans vos billets.
                    </Text>

                    <View style={styles.field}>
                        <Field
                            label="E-mail du destinataire"
                            icon="mail-outline"
                            placeholder="exemple@mail.com"
                            value={email}
                            onChangeText={setEmail}
                            error={error}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoComplete="email"
                            autoCorrect={false}
                            maxLength={AUTH_LIMITS.email}
                            onSubmitEditing={submit}
                            returnKeyType="send"
                        />
                    </View>

                    <View style={styles.actions}>
                        <Pressable onPress={submit} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                            <Text style={styles.primaryButtonText}>Transférer</Text>
                        </Pressable>
                        <Pressable onPress={onCancel} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                            <Text style={styles.secondaryButtonText}>Annuler</Text>
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(3, 29, 62, 0.55)',
        paddingHorizontal: 24,
    },
    card: {
        width: '100%',
        maxWidth: 340,
        alignItems: 'center',
        backgroundColor: COLORS.white,
        borderRadius: 20,
        paddingVertical: 28,
        paddingHorizontal: 24,
        shadowColor: COLORS.navy,
        shadowOpacity: 0.15,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
    },
    iconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 18,
        backgroundColor: COLORS.background,
    },
    title: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
    message: { fontSize: 14, lineHeight: 20, textAlign: 'center', color: COLORS.navyLight, opacity: 0.8 },
    field: { alignSelf: 'stretch', marginTop: 18 },
    actions: { alignSelf: 'stretch', gap: 10, marginTop: 4 },
    primaryButton: {
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.navy,
    },
    primaryButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
    secondaryButton: {
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderColor: COLORS.border,
        borderWidth: 1,
    },
    secondaryButtonText: { color: COLORS.text, fontSize: 16, fontWeight: '700' },
    pressed: { opacity: 0.8 },
});
