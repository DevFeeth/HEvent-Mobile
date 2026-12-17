import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';

import ErrorPopup from '../components/ErrorPopup';
import Field from '../components/Field';
import LoadingPopup from '../components/LoadingPopup';
import SuccessPopup from '../components/SuccessPopup';
import { COLORS } from '../constants/colors';
import * as userService from '../services/userService';
import { selectUser } from '../store/authSlice';
import { AUTH_LIMITS, validateNewPassword } from '../utils/validators/authValidators';
import { validateForm } from '../utils/validators/common';
import useFormErrors from '../hooks/useFormErrors';

const EMPTY_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function ScreenChangePassword() {
    const navigation = useNavigation();
    const user = useSelector(selectUser);
    const [form, setForm] = useState(EMPTY_FORM);
    const [visible, setVisible] = useState({});
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const rules = {
        currentPassword: (value) => value ? null : 'Mot de passe actuel requis',
        newPassword: (value) => validateNewPassword(value, user ?? {}),
        confirmPassword: (value) => !value ? 'Confirmation requise' : value !== form.newPassword ? 'Les mots de passe ne correspondent pas' : null,
    };
    const { errors, touch, validateAll } = useFormErrors(validateForm(form, rules));

    const update = (field) => (value) => setForm((current) => ({ ...current, [field]: value }));
    const toggleVisible = (field) => setVisible((current) => ({ ...current, [field]: !current[field] }));
    const visibilityButton = (field) => (
        <Pressable onPress={() => toggleVisible(field)} hitSlop={10}>
            <Ionicons name={visible[field] ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.navyLight} />
        </Pressable>
    );

    const submit = async () => {
        setError(null);
        if (!validateAll()) return;
        setSubmitting(true);
        try {
            await userService.changePassword(form.currentPassword, form.newPassword);
            setSuccess(true);
        } catch (err) {
            setError(err);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.back}>
                    <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
                    <Text style={styles.backText}>Mon compte</Text>
                </Pressable>
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                    <View style={styles.card}>
                        <Text style={styles.title}>Changer mon mot de passe</Text>
                        <Text style={styles.subtitle}>Saisis ton mot de passe actuel, puis choisis-en un nouveau.</Text>
                        <View style={styles.separator} />
                        <Field label="Mot de passe actuel" icon="lock-closed-outline" placeholder="Mot de passe actuel"
                            value={form.currentPassword} onChangeText={update('currentPassword')} error={errors.currentPassword}
                            onBlur={touch('currentPassword')} secureTextEntry={!visible.currentPassword}
                            autoComplete="current-password" maxLength={AUTH_LIMITS.passwordMax} right={visibilityButton('currentPassword')} />
                        <Field label="Nouveau mot de passe" icon="lock-closed-outline" placeholder="Nouveau mot de passe"
                            value={form.newPassword} onChangeText={update('newPassword')} error={errors.newPassword}
                            onBlur={touch('newPassword')} secureTextEntry={!visible.newPassword}
                            autoComplete="new-password" maxLength={AUTH_LIMITS.passwordMax} right={visibilityButton('newPassword')} />
                        <Field label="Confirmer le nouveau mot de passe" icon="lock-closed-outline" placeholder="Confirmer le mot de passe"
                            value={form.confirmPassword} onChangeText={update('confirmPassword')} error={errors.confirmPassword}
                            onBlur={touch('confirmPassword')} secureTextEntry={!visible.confirmPassword}
                            autoComplete="new-password" maxLength={AUTH_LIMITS.passwordMax} right={visibilityButton('confirmPassword')} />
                        <Pressable onPress={submit} disabled={submitting} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                            <Text style={styles.primaryButtonText}>Enregistrer le nouveau mot de passe</Text>
                        </Pressable>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
            <LoadingPopup visible={submitting} title="Modification..." />
            <ErrorPopup error={error} onClose={() => setError(null)} messages={{ 400: { title: 'Mot de passe incorrect', message: 'Le mot de passe actuel saisi est incorrect.' } }} />
            <SuccessPopup visible={success} title="Mot de passe modifié" message="Ton nouveau mot de passe est maintenant actif."
                buttonLabel="Terminer" onClose={() => { setSuccess(false); navigation.goBack(); }} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 16 },
    flex: { flex: 1 },
    content: { paddingTop: 12, paddingBottom: 120 },
    back: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8 },
    backText: { fontSize: 16, fontWeight: '700', color: COLORS.navy },
    card: { backgroundColor: COLORS.white, borderRadius: 28, padding: 22, shadowColor: COLORS.navy, shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
    title: { fontSize: 26, fontWeight: '700', color: COLORS.text },
    subtitle: { fontSize: 15, color: COLORS.navyLight, opacity: 0.7, marginTop: 4, lineHeight: 21 },
    separator: { height: 1, backgroundColor: COLORS.border, marginTop: 14, marginBottom: 18 },
    primaryButton: { alignItems: 'center', justifyContent: 'center', minHeight: 54, paddingHorizontal: 12, backgroundColor: COLORS.navy, borderRadius: 16, marginTop: 4 },
    primaryButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '700', textAlign: 'center' },
    pressed: { opacity: 0.8 },
});
