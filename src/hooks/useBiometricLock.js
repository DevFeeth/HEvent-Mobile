import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import {
    authenticate,
    isBiometricAvailable,
    loadBiometricLock,
    saveBiometricLock,
} from '../services/biometricService';
import { selectBiometricLock, setBiometricLock } from '../store/settingsSlice';

// Verrouillage des billets par empreinte / visage
export default function useBiometricLock() {
    const dispatch = useDispatch();
    const stored = useSelector(selectBiometricLock);
    const [available, setAvailable] = useState(null);

    useEffect(() => {
        let active = true;
        isBiometricAvailable().then((value) => active && setAvailable(value));
        if (stored === null) {
            loadBiometricLock()
                .catch(() => false)
                .then((value) => active && dispatch(setBiometricLock(value)));
        }
        return () => {
            active = false;
        };
    }, [dispatch, stored]);

    const enabled = !!stored;

    // Activer comme désactiver demande une authentification : personne d'autre ne peut retirer le verrou
    const setEnabled = useCallback(
        async (value) => {
            const ok = await authenticate(
                value ? 'Activer le verrouillage des billets' : 'Désactiver le verrouillage des billets'
            );
            if (!ok) return false;
            await saveBiometricLock(value);
            dispatch(setBiometricLock(value));
            return true;
        },
        [dispatch]
    );

    // À appeler avant d'afficher un billet. Sans verrou, ou si le téléphone n'a plus de biométrie
    // (empreintes supprimées), on laisse passer : sinon l'utilisateur perdrait l'accès à ses billets
    const unlock = useCallback(async () => {
        if (!enabled) return true;
        if (!(await isBiometricAvailable())) return true;
        return authenticate('Déverrouiller votre billet');
    }, [enabled]);

    return { available, enabled, setEnabled, unlock };
}
