export const OfficeMockup = ({ files }: { files: readonly string[] }) => (
	<>
		{files.map(file => (
			<div className='flex justify-between border px-3 py-2.5' key={file}>
				<span>{file}</span>
				<span className='font-mono text-muted-foreground'>→ PDF</span>
			</div>
		))}
	</>
);
