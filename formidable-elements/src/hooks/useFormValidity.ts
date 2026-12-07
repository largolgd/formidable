import {type RefObject, useCallback, useEffect, useState} from 'react';
import {areInputsValid} from '~/hooks/useCustomFormValidation';
import {FORM_LOGIC_INVALIDATE_EVENT} from '~/utils/logicProviders';

interface UseFormValidityOptions {
	formRef: RefObject<HTMLFormElement | null>;
	/** Off (authoring): nothing is read and the form is reported valid. */
	enabled: boolean;
	/** The step on screen, whose controls Next waits for. */
	currentStep: number;
	isMultiStep: boolean;
	isOneAtATime: boolean;
	/** Changes whenever a field action's verdict (a customValidity) changed: no DOM event says it. */
	verdictKey: unknown;
}

/**
 * Whether the form, and the part of it the visitor is on, hold their constraints right now — read silently,
 * so that the Submit and Next buttons can wait for it. Nothing is drawn: the messages still appear when a
 * field is left or when a button is pressed.
 *
 * - `isFormValid`: every control of the form (Submit).
 * - `isPageValid`: the controls of the step on screen, or of the screen on display in One-at-a-time (Next).
 */
export function useFormValidity({formRef, enabled, currentStep, isMultiStep, isOneAtATime, verdictKey}: UseFormValidityOptions) {
	// Valid until read: the server's markup, and a visitor without JavaScript, keep a usable button.
	const [validity, setValidity] = useState({isFormValid: true, isPageValid: true});

	const sync = useCallback(() => {
		const form = formRef.current;
		if (!enabled || !form) return;

		let page: HTMLElement[] = [form];
		if (isOneAtATime) {
			const screen = Array.from(form.querySelectorAll<HTMLElement>('[data-fmdb-screen-active]'));
			if (screen.length > 0) page = screen;
		} else if (isMultiStep) {
			const step = form.querySelectorAll<HTMLElement>('[data-fmdb-step]')[currentStep];
			if (step) page = [step];
		}

		const next = {isFormValid: areInputsValid([form]), isPageValid: areInputsValid(page)};
		setValidity(previous => previous.isFormValid === next.isFormValid && previous.isPageValid === next.isPageValid ? previous : next);
	}, [formRef, enabled, currentStep, isMultiStep, isOneAtATime]);

	useEffect(() => {
		const form = formRef.current;
		if (!enabled || !form) return;

		// Run after the logic's own listeners (registered earlier by useMultiStep): a field it just hid or shown
		// is read as it now is.
		const onChange = () => sync();
		// A reset restores the defaults after the event.
		const onReset = () => setTimeout(sync, 0);
		sync();
		form.addEventListener('input', onChange);
		form.addEventListener('change', onChange);
		form.addEventListener('reset', onReset);
		document.addEventListener(FORM_LOGIC_INVALIDATE_EVENT, onChange);

		// A control disabled by the logic, a screen shown, a value written by a script: no event, a marker.
		const observer = new MutationObserver(() => sync());
		observer.observe(form, {
			subtree: true,
			attributes: true,
			attributeFilter: ['disabled', 'required', 'data-fmdb-logic-hidden', 'data-fmdb-screen-active', 'data-fmdb-prefilled'],
		});

		return () => {
			form.removeEventListener('input', onChange);
			form.removeEventListener('change', onChange);
			form.removeEventListener('reset', onReset);
			document.removeEventListener(FORM_LOGIC_INVALIDATE_EVENT, onChange);
			observer.disconnect();
		};
	}, [formRef, enabled, sync]);

	// A verdict of a field action, or any render that changed what is on screen.
	useEffect(() => {
		sync();
	}, [sync, verdictKey]);

	return enabled ? validity : {isFormValid: true, isPageValid: true};
}
