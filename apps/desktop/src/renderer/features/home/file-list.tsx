import { FileCard } from '../../shared/components/file-card';
import { formatBytes } from '../../shared/format/format-bytes';
import { useLocale } from '../../shared/hooks/use-locale';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useFiles } from '../../shared/stores/files-store';

/** The chosen files, each with its size (and pages, for a PDF). */
export const FileList = () => {
	const files = useFiles(state => state.files);
	const remove = useFiles(state => state.remove);
	const locale = useLocale();
	const t = useTranslate();

	return (
		<ul className='grid max-h-72 grid-cols-3 gap-3 overflow-y-auto'>
			{files.map(file => (
				<li key={file.path}>
					<FileCard
						description={[formatBytes(file.bytes, locale), file.pages === null ? null : t('home.pages', { count: file.pages })].filter(Boolean).join(' · ')}
						name={file.name}
						preview={file.preview}
						remove={{ label: t('home.remove', { name: file.name }), run: () => remove(file.path) }}
					/>
				</li>
			))}
		</ul>
	);
};
