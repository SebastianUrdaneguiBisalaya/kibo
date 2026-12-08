export const StampMockup = ({ text }: { text: string }) => (
	<div className='relative mx-auto h-32 w-26 overflow-hidden bg-[#e9e9e7]'>
		<span className='absolute top-14 -left-3 w-32 -rotate-50 text-center text-lg font-bold text-black/30'>{text}</span>
		<span className='absolute right-2 bottom-1.5 text-[10px] text-[#222]'>3</span>
	</div>
);
