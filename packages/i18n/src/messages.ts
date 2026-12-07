import { DEFAULT_LOCALE, type Locale } from './index';

const en = {
	'file.unsupported': 'Some files were left out: no tool works with them.',
	'home.drop': 'Drop files here or click to choose them',
	'home.dropActive': 'Drop them',
	'home.manyFiles': '{count} files',
	'home.oneFile': '{count} file',
	'home.pages': '{count} p.',
	'home.remove': 'Remove {name}',
	'home.removeAll': 'Remove all',
	'tools.compressImages': 'Compress images',
	'tools.compressImagesHint': 'PNG JPG WebP AVIF GIF SVG',
	'tools.compressPdf': 'Compress PDF',
	'tools.compressPdfHint': 'Shrinks the images inside',
	'tools.merge': 'Merge PDF',
	'tools.mergeHint': 'In the order you choose',
	'tools.powerpoint': 'PowerPoint to PDF',
	'tools.powerpointHint': '.ppt .pptx',
	'tools.split': 'Split PDF',
	'tools.splitHint': 'By page ranges',
	'tools.word': 'Word to PDF',
	'tools.wordHint': '.doc .docx',
	'components.busy': 'A download is already in progress.',
	'components.cancelled': 'The download was cancelled.',
	'components.checksumMismatch': 'The download is damaged. Try again.',
	'components.downloadFailed': 'The download failed. Check your connection and try again.',
	'components.extractFailed': 'The download could not be unpacked.',
	'components.removeFailed': 'It could not be removed. Close anything that is using it and try again.',
	'components.unsupported': 'This download is not available for your computer.',
	'file.notAllowed': 'Pick the file again to give Kibo access to it.',
	'file.unreadable': 'The file cannot be read. It may be damaged, protected or no longer there.',
	'image.notSmaller': 'This image is already optimized.',
	'image.processingFailed': 'The image could not be processed.',
	'image.unsupportedFormat': 'This image format is not supported.',
	'notifications.taskDone': 'Your files are ready.',
	'notifications.taskFailed': 'Something went wrong. Open Kibo to see what happened.',
	'notifications.taskNoOutput': 'Nothing was saved. Open Kibo to see why.',
	'office.componentMissing': 'Download LibreOffice to convert documents.',
	'office.conversionFailed': 'The document could not be converted.',
	'office.unsupportedFormat': 'This document format is not supported.',
	'onboarding.start': 'Get started',
	'onboarding.title': 'What is your name?',
	'pdf.invalidFile': 'This PDF cannot be read. It may be damaged or password protected.',
	'pdf.invalidPage': 'Page {page} does not exist: the PDF has {pages} pages.',
	'pdf.invalidRange': 'Pages {from}-{to} are not valid: the PDF has {pages} pages.',
	'pdf.notSmaller': 'This PDF is already optimized.',
	'pdf.processingFailed': 'The PDF could not be processed.',
	'profile.choosePhoto': 'Choose a profile picture',
	'profile.name': 'Your name',
	'profile.nameRequired': 'Write your name to continue.',
	'profile.photoHint': 'Profile picture, optional. Everything stays on your computer.',
	'profile.photoSaved': 'Picture saved',
	'settings.avatarFormat': 'This picture format is not supported.',
	'settings.avatarTooLarge': 'The picture is too large.',
	'shared.close': 'Close',
	'shell.greeting': 'What do you want to transform today, {name}?',
	'shell.openSettings': 'Settings',
	'system.invalidAnswer': 'Something went wrong. Try again.',
	'system.unexpected': 'Something went wrong. Try again.',
	'task.invalidRequest': 'The task could not start.',
	'task.unknownKind': 'The task could not start.',
	'task.workerCrashed': 'The task stopped unexpectedly. Try again.',
	'validation.invalid': 'Check the information and try again.',
} as const;

export type MessageKey = keyof typeof en;

const es: Record<MessageKey, string> = {
	'file.unsupported': 'Se dejaron fuera algunos archivos: ninguna herramienta los admite.',
	'home.drop': 'Suelta archivos aquí o haz clic para elegirlos',
	'home.dropActive': 'Suéltalos',
	'home.manyFiles': '{count} archivos',
	'home.oneFile': '{count} archivo',
	'home.pages': '{count} págs.',
	'home.remove': 'Quitar {name}',
	'home.removeAll': 'Quitar todo',
	'tools.compressImages': 'Comprimir imágenes',
	'tools.compressImagesHint': 'PNG JPG WebP AVIF GIF SVG',
	'tools.compressPdf': 'Comprimir PDF',
	'tools.compressPdfHint': 'Reduce las imágenes internas',
	'tools.merge': 'Unir PDF',
	'tools.mergeHint': 'En el orden que elijas',
	'tools.powerpoint': 'PowerPoint a PDF',
	'tools.powerpointHint': '.ppt .pptx',
	'tools.split': 'Dividir PDF',
	'tools.splitHint': 'Por rangos de páginas',
	'tools.word': 'Word a PDF',
	'tools.wordHint': '.doc .docx',
	'components.busy': 'Ya hay una descarga en curso.',
	'components.cancelled': 'Se canceló la descarga.',
	'components.checksumMismatch': 'La descarga está dañada. Inténtalo de nuevo.',
	'components.downloadFailed': 'La descarga falló. Revisa tu conexión e inténtalo de nuevo.',
	'components.extractFailed': 'No se pudo descomprimir la descarga.',
	'components.removeFailed': 'No se pudo eliminar. Cierra lo que lo esté usando e inténtalo de nuevo.',
	'components.unsupported': 'Esta descarga no está disponible para tu computadora.',
	'file.notAllowed': 'Vuelve a elegir el archivo para que Kibo pueda abrirlo.',
	'file.unreadable': 'No se puede leer el archivo. Puede estar dañado, protegido o ya no existir.',
	'image.notSmaller': 'Esta imagen ya está optimizada.',
	'image.processingFailed': 'No se pudo procesar la imagen.',
	'image.unsupportedFormat': 'Este formato de imagen no es compatible.',
	'notifications.taskDone': 'Tus archivos están listos.',
	'notifications.taskFailed': 'Algo salió mal. Abre Kibo para ver qué pasó.',
	'notifications.taskNoOutput': 'No se guardó nada. Abre Kibo para ver por qué.',
	'office.componentMissing': 'Descarga LibreOffice para convertir documentos.',
	'office.conversionFailed': 'No se pudo convertir el documento.',
	'office.unsupportedFormat': 'Este formato de documento no es compatible.',
	'onboarding.start': 'Empezar',
	'onboarding.title': '¿Cómo te llamas?',
	'pdf.invalidFile': 'No se puede leer este PDF. Puede estar dañado o protegido con contraseña.',
	'pdf.invalidPage': 'La página {page} no existe: el PDF tiene {pages} páginas.',
	'pdf.invalidRange': 'Las páginas {from}-{to} no son válidas: el PDF tiene {pages} páginas.',
	'pdf.notSmaller': 'Este PDF ya está optimizado.',
	'pdf.processingFailed': 'No se pudo procesar el PDF.',
	'profile.choosePhoto': 'Elegir foto de perfil',
	'profile.name': 'Tu nombre',
	'profile.nameRequired': 'Escribe tu nombre para continuar.',
	'profile.photoHint': 'Foto de perfil, opcional. Todo se guarda solo en tu computadora.',
	'profile.photoSaved': 'Foto guardada',
	'settings.avatarFormat': 'Este formato de foto no es compatible.',
	'settings.avatarTooLarge': 'La foto es demasiado grande.',
	'shared.close': 'Cerrar',
	'shell.greeting': '¿Qué quieres transformar hoy, {name}?',
	'shell.openSettings': 'Ajustes',
	'system.invalidAnswer': 'Algo salió mal. Inténtalo de nuevo.',
	'system.unexpected': 'Algo salió mal. Inténtalo de nuevo.',
	'task.invalidRequest': 'No se pudo iniciar la tarea.',
	'task.unknownKind': 'No se pudo iniciar la tarea.',
	'task.workerCrashed': 'La tarea se detuvo de forma inesperada. Inténtalo de nuevo.',
	'validation.invalid': 'Revisa los datos e inténtalo de nuevo.',
};

const messages: Record<Locale, Record<MessageKey, string>> = { en, es };

type Params = Record<string, string | number>;

/**
 * The text for `key` in `locale`, with each `{name}` replaced by `params.name`. Only the UI layer (renderer,
 * notifications) translates; backend packages return keys.
 */
export const translate = (locale: Locale, key: MessageKey, params: Params = {}): string =>
	(messages[locale][key] ?? messages[DEFAULT_LOCALE][key]).replace(/\{(\w+)\}/g, (placeholder: string, name: string) => String(params[name] ?? placeholder));

const isMessageKey = (key: string): key is MessageKey => Object.hasOwn(en, key);

/**
 * The text for an error returned by a service. Rejected input (`validation.<zod code>`) shares one message, and a key
 * with no translation gets the unexpected error one.
 */
export const translateIssue = (locale: Locale, { key, params }: { key: string; params: Params }): string => {
	if (isMessageKey(key)) return translate(locale, key, params);
	return translate(locale, key.startsWith('validation.') ? 'validation.invalid' : 'system.unexpected');
};
