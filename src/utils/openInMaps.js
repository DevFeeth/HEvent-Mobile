import { Linking, Platform } from 'react-native';

// Ouvre l'emplacement de l'événement : Plans sur iOS, Google Maps sur Android
// (le lien https ouvre l'app si elle est installée, sinon le navigateur)
export function openInMaps({ latitude, longitude }, label) {
    const position = `${latitude},${longitude}`;
    const url =
        Platform.OS === 'ios'
            ? `https://maps.apple.com/?ll=${position}&q=${encodeURIComponent(label || position)}`
            : `https://www.google.com/maps/search/?api=1&query=${position}`;
    return Linking.openURL(url);
}
