import { useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Chip } from './EventForm';
import Field from './Field';
import { COLORS } from '../constants/colors';
import useFormErrors from '../hooks/useFormErrors';
import { addPromoCode } from '../services/promoCodeService';
import { ApiError, getErrorContent } from '../utils/ApiError';
import { maskDateInput } from '../utils/formatDateTime';
import { validateForm } from '../utils/validators/common';
import { parseDateInput, parsePrice, PROMO_CODE_RULES, PROMO_LIMITS } from '../utils/validators/eventValidators';

// Doublon générique de l'API : sur cet écran, c'est forcément le code (unique sur toute la plateforme)
const REFUSALS = {
    'This value is already in use': 'Ce code est déjà utilisé, choisissez-en un autre.',
};

const EMPTY = {
    code: '',
    discount_type: 'PERCENTAGE',
    discount_value: '',
    start_date: '',
    end_date: '',
    max_uses: '',
    min_order_amount: '',
};

const TYPES = [
    { value: 'PERCENTAGE', label: 'Pourcentage (%)' },
    { value: 'FIXED_AMOUNT', label: 'Montant fixe (€)' },
];

// Le code est valable du début du premier jour à la fin du dernier jour (heure du téléphone)
const toApi = (form) => {
    const end = parseDateInput(form.end_date);
    end.setHours(23, 59, 59);
    const payload = {
        code: form.code.trim().toUpperCase(),
        discount_type: form.discount_type,
        discount_value: parsePrice(form.discount_value),
        start_at: parseDateInput(form.start_date).toISOString(),
        end_at: end.toISOString(),
    };
    if (form.max_uses) payload.max_uses = Number(form.max_uses);
    if (form.min_order_amount.trim()) payload.min_order_amount = parsePrice(form.min_order_amount);
    return payload;
};

export default function PromoCodeSheet({ visible, eventId, onClose, onSaved }) {
    const [form, setForm] = useState(EMPTY);
    const { errors: fieldErrors, touch, validateAll } = useFormErrors(validateForm(form, PROMO_CODE_RULES));
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);

    const update = (field, mask) => (value) =>
        setForm((f) => ({ ...f, [field]: mask ? mask(value) : value }));
    const amountMask = (v) => v.replace(/[^\d.,]/g, '');

    const submit = async () => {
        setError(null);
        if (!validateAll()) return;
        setSaving(true);
        try {
            await addPromoCode(eventId, toApi(form));
            onSaved();
        } catch (err) {
            setError((err instanceof ApiError && REFUSALS[err.message]) || getErrorContent(err).message);
        } finally {
            setSaving(false);
        }
    };

    const isPercentage = form.discount_type === 'PERCENTAGE';

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={saving ? () => {} : onClose}
        >
            <KeyboardAvoidingView
                style={styles.backdrop}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <Pressable style={StyleSheet.absoluteFill} onPress={saving ? undefined : onClose} />
                <View style={styles.sheet}>
                    <View style={styles.handle} />
                    <View style={styles.header}>
                        <Text style={styles.title}>Nouveau code promo</Text>
                        <Pressable onPress={onClose} disabled={saving} hitSlop={10}>
                            <Ionicons name="close" size={24} color={COLORS.navy} />
                        </Pressable>
                    </View>

                    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                        <Field
                            label="Code"
                            icon="pricetag-outline"
                            placeholder="Ex. ETE2026"
                            value={form.code}
                            onChangeText={update('code', (v) => v.toUpperCase())}
                            error={fieldErrors.code}
                            onBlur={touch('code')}
                            maxLength={PROMO_LIMITS.code}
                            autoCapitalize="characters"
                            autoCorrect={false}
                        />

                        <Text style={styles.label}>Type de réduction</Text>
                        <View style={styles.chips}>
                            {TYPES.map((t) => (
                                <Chip
                                    key={t.value}
                                    label={t.label}
                                    selected={form.discount_type === t.value}
                                    onPress={() => update('discount_type')(t.value)}
                                />
                            ))}
                        </View>

                        <Field
                            label={isPercentage ? 'Réduction (%)' : 'Réduction (€)'}
                            icon={isPercentage ? 'trending-down-outline' : 'cash-outline'}
                            placeholder={isPercentage ? 'Ex. 10' : 'Ex. 5,00'}
                            value={form.discount_value}
                            onChangeText={update('discount_value', amountMask)}
                            error={fieldErrors.discount_value}
                            onBlur={touch('discount_value')}
                            keyboardType="decimal-pad"
                            maxLength={11}
                        />

                        <View style={styles.twoCols}>
                            <View style={styles.col}>
                                <Field
                                    label="Valable du"
                                    icon="calendar-outline"
                                    placeholder="JJ/MM/AAAA"
                                    value={form.start_date}
                                    onChangeText={update('start_date', maskDateInput)}
                                    error={fieldErrors.start_date}
                                    onBlur={touch('start_date')}
                                    keyboardType="number-pad"
                                />
                            </View>
                            <View style={styles.col}>
                                <Field
                                    label="Au (inclus)"
                                    icon="calendar-outline"
                                    placeholder="JJ/MM/AAAA"
                                    value={form.end_date}
                                    onChangeText={update('end_date', maskDateInput)}
                                    error={fieldErrors.end_date}
                                    onBlur={touch('end_date')}
                                    keyboardType="number-pad"
                                />
                            </View>
                        </View>

                        <View style={styles.twoCols}>
                            <View style={styles.col}>
                                <Field
                                    label="Utilisations max."
                                    icon="repeat-outline"
                                    placeholder="Illimité"
                                    value={form.max_uses}
                                    onChangeText={update('max_uses', (v) => v.replace(/\D/g, ''))}
                                    error={fieldErrors.max_uses}
                                    onBlur={touch('max_uses')}
                                    keyboardType="number-pad"
                                    maxLength={9}
                                />
                            </View>
                            <View style={styles.col}>
                                <Field
                                    label="Commande min. (€)"
                                    icon="cart-outline"
                                    placeholder="Aucune"
                                    value={form.min_order_amount}
                                    onChangeText={update('min_order_amount', amountMask)}
                                    error={fieldErrors.min_order_amount}
                                    onBlur={touch('min_order_amount')}
                                    keyboardType="decimal-pad"
                                    maxLength={11}
                                />
                            </View>
                        </View>

                        {!!error && (
                            <View style={styles.errorBox}>
                                <Ionicons name="alert-circle-outline" size={18} color={COLORS.error} />
                                <Text style={styles.errorText}>{error}</Text>
                            </View>
                        )}

                        <Pressable
                            onPress={submit}
                            disabled={saving}
                            style={({ pressed }) => [styles.primaryButton, (pressed || saving) && styles.pressed]}
                        >
                            {saving ? (
                                <ActivityIndicator color={COLORS.white} />
                            ) : (
                                <Text style={styles.primaryButtonText}>Créer le code promo</Text>
                            )}
                        </Pressable>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(3, 29, 62, 0.45)',
    },
    sheet: {
        maxHeight: '90%',
        backgroundColor: COLORS.white,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 22,
        paddingTop: 10,
        paddingBottom: 34,
    },
    handle: {
        alignSelf: 'center',
        width: 40,
        height: 5,
        borderRadius: 3,
        backgroundColor: COLORS.border,
        marginBottom: 14,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 18,
    },
    title: { fontSize: 20, fontWeight: '700', color: COLORS.text },
    label: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    twoCols: { flexDirection: 'row', gap: 12 },
    col: { flex: 1 },
    errorBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 67, 67, 0.08)',
        marginBottom: 12,
    },
    errorText: { flex: 1, fontSize: 14, color: COLORS.error },
    primaryButton: {
        alignItems: 'center',
        justifyContent: 'center',
        height: 54,
        backgroundColor: COLORS.navy,
        borderRadius: 16,
        marginTop: 4,
    },
    primaryButtonText: { color: COLORS.white, fontSize: 17, fontWeight: '700' },
    pressed: { opacity: 0.8 },
});
