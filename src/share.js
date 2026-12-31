import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { fileName, toHtml } from './pdf';
import { C } from './ui';

// Makes the PDF, gives it a readable name and opens the phone's share menu.
export async function sharePdf(rep) {
  if (Platform.OS === 'web') { // browser preview only: opens the print window
    const page = window.open('', '_blank');
    page.document.write(toHtml(rep, C.cover, 40));
    page.document.close();
    return page.print();
  }
  const ios = Platform.OS === 'ios';
  const { uri } = await Print.printToFileAsync({ html: toHtml(rep, C.cover, ios ? 0 : 40), width: 595, height: 842, ...(ios && { margins: { top: 40, right: 40, bottom: 40, left: 40 } }) });
  const file = new File(Paths.cache, fileName(rep));
  await new File(uri).move(file, { overwrite: true });
  await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Share PDF' });
}
