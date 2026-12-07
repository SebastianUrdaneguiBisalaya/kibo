import { ToggleGroup, ToggleGroupItem } from '@kibo/ui/components/toggle-group';

type ChoiceFieldProps<T extends string> = {
	label: string;
	onChange: (value: T) => void;
	options: readonly { label: string; value: T }[];
	value: T;
};

/** One option out of a few, side by side. */
export const ChoiceField = <T extends string>({ label, onChange, options, value }: ChoiceFieldProps<T>) => (
	<div className='flex items-center justify-between gap-6'>
		<span>{label}</span>
		<ToggleGroup
			aria-label={label}
			onValueChange={values => {
				// Pressing the chosen one again would leave none, so it is ignored.
				const next = options.find(option => option.value === values[0]);
				if (next !== undefined) onChange(next.value);
			}}
			spacing={0}
			value={[value]}
			variant='outline'
		>
			{options.map(option => (
				<ToggleGroupItem className='aria-pressed:bg-primary aria-pressed:text-primary-foreground' key={option.value} value={option.value}>
					{option.label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	</div>
);
