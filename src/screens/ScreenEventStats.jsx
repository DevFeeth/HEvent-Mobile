import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';

import ErrorPopup from '../components/ErrorPopup';
import LoadingPopup from '../components/LoadingPopup';
import { COLORS } from '../constants/colors';
import useFetch from '../hooks/useFetch';
import { getEventTickets } from '../services/ticketService';
import { getTicketTypesByEvent } from '../services/ticketTypeService';

const PAGE_SIZE = 25;

const ownerName = (ticket) =>
    [ticket.users?.first_name, ticket.users?.last_name].filter(Boolean).join(' ') || 'Participant';

const fetchStats = (eventId, signal) =>
    Promise.all([getTicketTypesByEvent(eventId, signal), getEventTickets(eventId, signal)]).then(
        ([ticketTypes, tickets]) => ({ ticketTypes, tickets })
    );

export default function ScreenEventStats() {
    const navigation = useNavigation();
    const { params } = useRoute();
    const event = params.event;
    const { data, loading, error, refetch } = useFetch((signal) => fetchStats(event.id, signal), [event.id]);
    const [shownCount, setShownCount] = useState(PAGE_SIZE);

    const stats = useMemo(() => {
        if (!data) return null;
        // Les billets annulés libèrent leur place : ils ne comptent ni comme vendus ni comme participants
        const attendees = data.tickets.filter((t) => t.status !== 'CANCELLED');
        const remaining = data.ticketTypes.reduce((sum, t) => sum + t.remaining_quantity, 0);
        const scanned = attendees.filter((t) => t.status === 'USED').length;
        return { attendees, sold: attendees.length, remaining, scanned };
    }, [data]);

    const attendees = stats?.attendees ?? [];
    const shown = attendees.slice(0, shownCount);
    const capacity = stats ? stats.sold + stats.remaining : 0;
    const progress = capacity > 0 ? stats.sold / capacity : 0;

    return (
        <SafeAreaView style={styles.container}>
            <FlatList
                data={shown}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
                refreshControl={
                    <RefreshControl refreshing={loading && !!data} onRefresh={refetch} tintColor={COLORS.navy} />
                }
                ListHeaderComponent={
                    <>
                        <LinearGradient
                            colors={[COLORS.navy, COLORS.navyLight]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.header}
                        >
                            <Pressable
                                onPress={() => navigation.goBack()}
                                hitSlop={10}
                                style={({ pressed }) => [styles.back, pressed && styles.pressed]}
                            >
                                <Ionicons name="chevron-back" size={14} color={COLORS.white} />
                                <Text style={styles.backText}>Mes événements</Text>
                            </Pressable>
                            <Text style={styles.title}>Statistiques</Text>
                            <Text style={styles.subtitle} numberOfLines={2}>
                                {event.name}
                            </Text>
                        </LinearGradient>

                        {stats && (
                            <>
                                <View style={styles.tiles}>
                                    <StatTile icon="ticket-outline" label="Billets vendus" value={stats.sold} />
                                    <StatTile icon="layers-outline" label="Billets restants" value={stats.remaining} />
                                </View>

                                <View style={styles.progressCard}>
                                    <View style={styles.progressRow}>
                                        <Text style={styles.progressLabel}>Remplissage</Text>
                                        <Text style={styles.progressValue}>
                                            {Math.round(progress * 100)} % · {stats.sold}/{capacity}
                                        </Text>
                                    </View>
                                    <View style={styles.progressTrack}>
                                        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
                                    </View>
                                    <Text style={styles.progressNote}>
                                        {stats.scanned} billet{stats.scanned > 1 ? 's' : ''} scanné
                                        {stats.scanned > 1 ? 's' : ''} à l’entrée
                                    </Text>
                                </View>

                                <View style={styles.sectionHeader}>
                                    <Text style={styles.sectionTitle}>Participants</Text>
                                    <View style={styles.countChip}>
                                        <Text style={styles.countText}>{attendees.length}</Text>
                                    </View>
                                </View>
                            </>
                        )}
                    </>
                }
                renderItem={({ item }) => <AttendeeRow ticket={item} />}
                ListEmptyComponent={
                    stats ? <Text style={styles.empty}>Aucun billet vendu pour le moment.</Text> : null
                }
                ListFooterComponent={
                    shown.length < attendees.length ? (
                        <Pressable
                            onPress={() => setShownCount((n) => n + PAGE_SIZE)}
                            style={({ pressed }) => [styles.more, pressed && styles.pressed]}
                        >
                            <Text style={styles.moreText}>
                                Voir {Math.min(PAGE_SIZE, attendees.length - shown.length)} de plus
                            </Text>
                        </Pressable>
                    ) : null
                }
            />

            <LoadingPopup
                visible={loading && !data && !error}
                message="Récupération des statistiques de l’événement."
            />
            <ErrorPopup error={error && !data ? error : null} onClose={() => navigation.goBack()} onRetry={refetch} />
        </SafeAreaView>
    );
}

function StatTile({ icon, label, value }) {
    return (
        <View style={styles.tile}>
            <View style={styles.tileIcon}>
                <Ionicons name={icon} size={18} color={COLORS.navy} />
            </View>
            <Text style={styles.tileValue}>{value}</Text>
            <Text style={styles.tileLabel}>{label}</Text>
        </View>
    );
}

function AttendeeRow({ ticket }) {
    const scanned = ticket.status === 'USED';
    return (
        <View style={styles.row}>
            <View style={styles.rowInfo}>
                <Text style={styles.rowName} numberOfLines={1}>
                    {ownerName(ticket)}
                </Text>
                <Text style={styles.rowMeta} numberOfLines={1}>
                    {[ticket.ticket_type?.name, ticket.users?.email].filter(Boolean).join(' · ')}
                </Text>
            </View>
            <View style={[styles.badge, { borderColor: scanned ? COLORS.success : COLORS.textMuted }]}>
                <Text style={[styles.badgeText, { color: scanned ? COLORS.success : COLORS.navyLight }]}>
                    {scanned ? 'Scanné' : 'Non scanné'}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 120 },

    header: {
        borderRadius: 24,
        padding: 18,
        gap: 6,
        shadowColor: COLORS.navy,
        shadowOpacity: 0.25,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
    },
    back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 2 },
    backText: { color: COLORS.white, fontSize: 13, opacity: 0.85 },
    title: { color: COLORS.white, fontSize: 26, fontWeight: '700' },
    subtitle: { color: 'rgba(255, 255, 255, 0.8)', fontSize: 14, lineHeight: 20 },

    tiles: { flexDirection: 'row', gap: 12, marginTop: 18 },
    tile: { flex: 1, backgroundColor: COLORS.white, borderRadius: 18, padding: 14, gap: 4 },
    tileIcon: {
        width: 34,
        height: 34,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#e9eef5',
        marginBottom: 6,
    },
    tileValue: { fontSize: 28, fontWeight: '700', color: COLORS.text },
    tileLabel: { fontSize: 13, color: COLORS.navyLight, opacity: 0.85 },

    progressCard: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, gap: 10, marginTop: 12 },
    progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    progressLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text },
    progressValue: { fontSize: 13, fontWeight: '600', color: COLORS.navyLight },
    progressTrack: { height: 8, borderRadius: 4, backgroundColor: COLORS.bar, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 4, backgroundColor: COLORS.navy },
    progressNote: { fontSize: 12, color: COLORS.navyLight, opacity: 0.8 },

    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 22,
        marginBottom: 12,
    },
    sectionTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
    countChip: { backgroundColor: COLORS.white, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
    countText: { fontSize: 12, fontWeight: '600', color: COLORS.text },

    separator: { height: 8 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: COLORS.white,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    rowInfo: { flex: 1, gap: 2 },
    rowName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
    rowMeta: { fontSize: 12, color: COLORS.navyLight, opacity: 0.8 },
    badge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
    badgeText: { fontSize: 11, fontWeight: '700' },

    empty: { textAlign: 'center', fontSize: 15, color: COLORS.navyLight, marginVertical: 24 },
    more: {
        alignSelf: 'center',
        height: 44,
        paddingHorizontal: 22,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.navy,
        marginTop: 16,
    },
    moreText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
    pressed: { opacity: 0.75 },
});
