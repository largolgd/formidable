import {type RefObject, useEffect} from 'react';
import {clearAllFieldErrors, clearFieldError, hasFieldError, isCustomErrorOnly, resolveValidationMessage, showFieldError} from '~/utils/validationUtils';

type FormInputElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

interface UseCustomValidationOptions {
	formRef: RefObject<HTMLFormElement | null>;
}

export function useCustomFormValidation({formRef}: UseCustomValidationOptions) {
	useEffect(() => {
		const form = formRef.current;
		if (!form) return;

		const handleInvalid = (e: Event) => {
			e.preventDefault();
			const input = e.target as FormInputElement;
			showFieldError(input, resolveValidationMessage(input));
		};

		const handleInput = (e: Event) => {
			const input = e.target as FormInputElement;
			if (input.validity.valid) {
				clearFieldError(input);
			}
		};

		// Submit and Next wait for the fields to hold, so the message cannot wait for a click on them: a field
		// left with a value that fails its constraint says so now. Choice and file controls say it on change.
		const handleFocusOut = (e: Event) => {
			const input = e.target;
			if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement || input instanceof HTMLTextAreaElement)) return;
			if (!input.willValidate) return;
			if (input instanceof HTMLInputElement && ['radio', 'checkbox', 'file'].includes(input.type)) return;
			if (input.validity.valid) {
				clearFieldError(input);
				return;
			}
			// a refusal another client drew stays as it is (see reportInvalidInputs)
			if (isCustomErrorOnly(input) && hasFieldError(input)) return;
			showFieldError(input, resolveValidationMessage(input));
		};

		const handleFormReset = () => {
			clearAllFieldErrors(form);
		};

		form.addEventListener('invalid', handleInvalid, true);
		form.addEventListener('input', handleInput);
		form.addEventListener('change', handleInput);
		form.addEventListener('focusout', handleFocusOut);
		form.addEventListener('reset', handleFormReset);

		return () => {
			form.removeEventListener('invalid', handleInvalid, true);
			form.removeEventListener('input', handleInput);
			form.removeEventListener('change', handleInput);
			form.removeEventListener('focusout', handleFocusOut);
			form.removeEventListener('reset', handleFormReset);
		};
	}, [formRef]);
}

export function validateInputs(container: HTMLElement): boolean {
	return reportInvalidInputs(container) === null;
}

/**
 * {@link validateInputs}, returning the first invalid control instead, or null when every control holds: a caller
 * whose control may sit off screen (another step, another screen of One-at-a-time) brings it back.
 */
export function reportInvalidInputs(container: HTMLElement): HTMLElement | null {
	const inputs = validatableControls(container);

	let firstInvalid: HTMLElement | null = null;
	let allValid = true;

	inputs.forEach(input => {
		if (!input.validity.valid) {
			// An error another client drew under a control it holds invalid through customValidity alone — a
			// field action's refusal, the contributor's HTML — stays: redrawing it from validationMessage
			// would turn it into its plain text at the moment the visitor most needs it.
			if (!(isCustomErrorOnly(input) && hasFieldError(input))) {
				showFieldError(input, resolveValidationMessage(input));
			}
			if (!firstInvalid) firstInvalid = input;
			allValid = false;
		} else {
			clearFieldError(input);
		}
	});

	if (firstInvalid) (firstInvalid as HTMLElement).focus();
	return allValid ? null : firstInvalid as HTMLElement | null;
}

/**
 * Whether every control of the containers holds its constraints — the same controls as {@link reportInvalidInputs},
 * but silent: nothing is drawn, nothing is focused. What the Submit and Next buttons read to know whether they
 * may be pressed.
 */
export function areInputsValid(containers: readonly HTMLElement[]): boolean {
	return containers.every(container => validatableControls(container).every(input => input.validity.valid));
}

function validatableControls(container: HTMLElement): FormInputElement[] {
	const allInputs = Array.from(container.querySelectorAll<FormInputElement>('input, select, textarea'));
	const seenGroups = new Set<string>();
	return allInputs.filter(input => {
		// Mirror the browser's own constraint validation: a control barred from it
		// (disabled — which is how conditional logic neutralizes a hidden field —
		// or a hidden-type input) must not block the submission. Its validity state
		// can be stale by design: a required checkbox group keeps its "select at
		// least one" customValidity while logic has it hidden and disabled, and no
		// change event will ever clear it there.
		if (!input.willValidate) return false;
		if (!(input instanceof HTMLInputElement)) return true;
		if (input.type !== 'radio' && input.type !== 'checkbox') return true;
		if (!input.name) return true;

		const groupKey = `${input.type}:${input.name}`;
		if (seenGroups.has(groupKey)) return false;
		seenGroups.add(groupKey);
		return true;
	});
}
