import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import ConfirmPopup from './ConfirmPopup';
import ErrorPopup from './ErrorPopup';
import PromoCodeSheet from './PromoCodeSheet';
import { COLORS } from '../constants/colors';
import useFetch from '../hooks/useFetch';
import { deletePromoCode, getPromoCodesByEvent } from '../services/promoCodeService';
import { formatPrice } from '../utils/formatPrice';

const MESSAGES = {
    409: {
        title: 'Action impossible',
        message: 'Ce code a déjà servi dans des commandes, il ne peut pas être supprimé.',
    },
};

const pad = (n) => String(n).padStart(2, '0');
// start_at / end_at sont de vrais instants : on les lit à l'heure du téléphone
const shortDate = (iso) => {
    const d = new Date(iso);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

const discountLabel = (p) =>
    p.discount_type === 'PERCENTAGE' ? `-${Number(p.discount_value)} %` : `-${formatPrice(p.discount_value)}`;

const conditions = (p) =>
    [
        `Du ${shortDate(p.start_at)} au ${shortDate(p.end_at)}`,
        p.max_uses !== null && `${p.max_uses} utilisation${p.max_uses > 1 ? 's' : ''} max.`,
        Number(p.min_order_amount) > 0 && `dès ${formatPrice(p.min_order_amount)}`,
    ]
        .filter(Boolean)
        .join(' · ');

export default function PromoCodeSection({ event }) {
    const promoCodes = useFetch((signal) => getPromoCodesByEvent(event.id, signal), [event.id]);
    const [sheetKey, setSheetKey] = useState(0);
    const [sheetVisible, setSheetVisible] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState(null);

    const list = promoCodes.data ?? [];
    const ready = Array.isArray(promoCodes.data);

    // Nouvelle clé à chaque ouverture : le formulaire repart vide
    const openSheet = () => {
        setSheetKey((k) => k + 1);
        setSheetVisible(true);
    };

    const onSaved = () => {
        setSheetVisible(false);
        promoCodes.refetch();
    };

    const remove = async (promoCode) => {
        setBusyId(promoCode.id);
        try {
            await deletePromoCode(promoCode.id);
            await promoCodes.refetch();
        } catch (err) {
            setError(err);
        } finally {
            setBusyId(null);
        }
    };

    return (
        <View style={styles.card}>
            <Text style={styles.sectionTitle}>Codes promo</Text>
            <Text style={styles.subtitle}>Les acheteurs les saisissent au moment de payer.</Text>

            {!ready && !promoCodes.error ? (
                <ActivityIndicator color={COLORS.navy} style={styles.loader} />
            ) : promoCodes.error && !ready ? (
                <Pressable onPress={promoCodes.refetch} style={styles.retry}>
                    <Ionicons name="refresh" size={16} color={COLORS.error} />
                    <Text style={styles.retryText}>Impossible de charger les codes promo. Réessayer</Text>
                </Pressable>
            ) : list.length === 0 ? (
                <Text style={styles.empty}>Aucun code promo pour cet événement.</Text>
            ) : (
                <View style={styles.list}>
                    {list.map((p) => {
                        const expired = new Date(p.end_at) < new Date();
                        const off = !p.is_active || expired;
                        return (
                            <View key={p.id} style={[styles.row, off && styles.rowOff]}>
                                <View style={styles.rowInfo}>
                                    <View style={styles.rowTop}>
                                        <Text style={styles.rowCode} numberOfLines={1}>
                                            {p.code}
                                        </Text>
                                        <Text style={styles.rowDiscount}>{discountLabel(p)}</Text>
                                    </View>
                                    <Text style={styles.rowMeta}>{conditions(p)}</Text>
                                    {off && (
                                        <Text style={styles.rowBadge}>{expired ? 'Expiré' : 'Désactivé'}</Text>
                                    )}
                                </View>
                                <Pressable
                                    onPress={() => setToDelete(p)}
                                    disabled={busyId === p.id}
                                    hitSlop={6}
                                    style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
                                >
                                    {busyId === p.id ? (
                                        <ActivityIndicator size="small" color={COLORS.error} />
                                    ) : (
                                        <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                                    )}
                                </Pressable>
                            </View>
                        );
                    })}
                </View>
            )}

            {ready && (
                <Pressable onPress={openSheet} style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
                    <Ionicons name="add" size={20} color={COLORS.navy} />
                    <Text style={styles.addText}>Ajouter un code promo</Text>
                </Pressable>
            )}

            <PromoCodeSheet
                key={sheetKey}
                visible={sheetVisible}
                eventId={event.id}
                onClose={() => setSheetVisible(false)}
                onSaved={onSaved}
            />
            <ErrorPopup error={error} onClose={() => setError(null)} messages={MESSAGES} />
            <ConfirmPopup
                visible={!!toDelete}
                title="Supprimer le code promo ?"
                message={`Voulez-vous vraiment supprimer « ${toDelete?.code ?? ''} » ? Cette action est définitive.`}
                confirmLabel="Supprimer"
                destructive
                onConfirm={() => {
                    const promoCode = toDelete;
                    setToDelete(null);
                    remove(promoCode);
                }}
                onCancel={() => setToDelete(null)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.white,
        borderRadius: 28,
        padding: 22,
        shadowColor: COLORS.navy,
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 3,
    },
    sectionTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
    subtitle: { fontSize: 13, color: COLORS.navyLight, opacity: 0.7, marginTop: 4, marginBottom: 16 },

    loader: { marginVertical: 16 },
    retry: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 12 },
    retryText: { fontSize: 14, color: COLORS.error, fontWeight: '600' },
    empty: { fontSize: 14, color: COLORS.navyLight, marginBottom: 12, lineHeight: 20 },

    list: { gap: 10 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    rowOff: { opacity: 0.6 },
    rowInfo: { flex: 1, gap: 3 },
    rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    rowCode: { flexShrink: 1, fontSize: 16, fontWeight: '700', color: COLORS.text, letterSpacing: 0.5 },
    rowDiscount: { fontSize: 15, fontWeight: '700', color: COLORS.success },
    rowMeta: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
    rowBadge: { fontSize: 12, fontWeight: '700', color: COLORS.error },
    iconButton: {
        width: 36,
        height: 36,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255, 67, 67, 0.08)',
    },

    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 48,
        borderRadius: 14,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: COLORS.navyLight,
        marginTop: 14,
    },
    addText: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
    pressed: { opacity: 0.75 },
});
