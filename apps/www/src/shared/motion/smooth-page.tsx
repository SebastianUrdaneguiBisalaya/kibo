'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { ReactNode } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollSmoother);

/** Where each `data-reveal` kind starts from, and the state it settles into. */
const REVEALS = {
	focus: [
		{ filter: 'blur(14px)', scale: 1.03 },
		{ filter: 'blur(0px)', scale: 1 },
	],
	settle: [{ scale: 0.96 }, { scale: 1 }],
	wipe: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }],
} satisfies Record<string, [gsap.TweenVars, gsap.TweenVars]>;

/** Smooth scrolling and the entrance animations of the page. Does nothing for those who prefer reduced motion. */
export const SmoothPage = ({ children }: { children: ReactNode }) => {
	useGSAP(() => {
		gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
			const smoother = ScrollSmoother.create({ smooth: 1 });

			for (const [kind, [from, to]] of Object.entries(REVEALS)) {
				ScrollTrigger.batch(`[data-reveal="${kind}"]`, {
					once: true,
					start: 'top 95%',
					onEnter: elements => {
						gsap.fromTo(elements, { autoAlpha: 0, ...from }, { autoAlpha: 1, ...to, clearProps: 'clipPath,filter,transform', duration: 0.9, ease: 'power3.out', stagger: 0.08 });
					},
				});
			}

			// The native jump to an anchor does not know about the smoothed position.
			const onClick = (event: MouseEvent) => {
				const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
				const hash = link?.getAttribute('href');
				if (!hash) return;
				event.preventDefault();
				history.pushState(null, '', hash);
				smoother.scrollTo(hash, true);
			};
			document.addEventListener('click', onClick);
			return () => document.removeEventListener('click', onClick);
		});
	});

	return (
		<div id='smooth-wrapper'>
			<div className='overflow-x-clip' id='smooth-content'>
				{children}
			</div>
		</div>
	);
};
