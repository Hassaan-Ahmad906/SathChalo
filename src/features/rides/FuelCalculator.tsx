import { useState } from 'react';
import { Modal } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { Screen } from '@/components/Screen';
import { SelectionField } from '@/components/SelectionField';
import { displayPKR } from './rideRepository';
import { estimateFuelShare, FuelInputError, type FuelEstimate, type FuelInputs } from './fuelEstimate';
export function FuelCalculator({ maximumOccupants, previous, disabled, onApply, getRouteDistance }: {
  maximumOccupants: number; previous: FuelEstimate | null; disabled: boolean; onApply: (estimate: FuelEstimate) => void; getRouteDistance?: () => string | null;
}) {
  const [open, setOpen] = useState(false), [attempted, setAttempted] = useState(false);
  const [inputs, setInputs] = useState<FuelInputs>(() => previous?.inputs ?? { distanceKm: '', efficiencyKmPerLitre: '', pricePerLitre: '', occupants: String(maximumOccupants) });
  const [mapped, setMapped] = useState(false);
  const mappedDistance = open ? getRouteDistance?.() : null;
  let estimate: FuelEstimate | null = null, error = '';
  try { estimate = estimateFuelShare(inputs, maximumOccupants); } catch (value) { error = value instanceof FuelInputError ? value.message : 'Check your estimate inputs.'; }
  const update = (key: keyof FuelInputs, value: string) => { setInputs(current => ({ ...current, [key]: value })); setAttempted(false); if (key === 'distanceKm') setMapped(false); };
  return <><Button label="Estimate fuel share" kind="secondary" disabled={disabled} onPress={() => {
    const distance = getRouteDistance?.();
    if (!inputs.distanceKm && distance) { setInputs(old => ({ ...old, distanceKm: distance })); setMapped(true); }
    setOpen(true);
  }} />
    <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
      <Screen title="Share the fuel cost" testID="screen-fuel-calculator" onBack={() => setOpen(false)} footer={<Button label="Use this estimate" disabled={disabled} onPress={() => {
        setAttempted(true); if (estimate) { onApply(estimate); setOpen(false); }
      }} />}>
        <Field surface label="Estimated route distance (km)" keyboardType="decimal-pad" placeholder="Your route estimate" value={inputs.distanceKm} onChangeText={v => update('distanceKm', v)} maxLength={8} />
        {mapped && <AppText variant="caption" tone="brandDark">From your selected road route · editable estimate.</AppText>}
        {!!mappedDistance && !mapped && <Button label="Use mapped route distance" kind="ghost" onPress={() => { const distance = getRouteDistance?.(); if (distance) { update('distanceKm', distance); setMapped(true); } }} />}
        <Field surface label="Fuel efficiency (km per litre)" keyboardType="decimal-pad" placeholder="For example, 15" value={inputs.efficiencyKmPerLitre} onChangeText={v => update('efficiencyKmPerLitre', v)} maxLength={6} />
        <Field surface label="Your fuel price (PKR per litre)" keyboardType="decimal-pad" placeholder="Enter the price you use" value={inputs.pricePerLitre} onChangeText={v => update('pricePerLitre', v)} maxLength={8} />
        <SelectionField label="Expected occupants, including driver" options={Array.from({ length: maximumOccupants - 1 }, (_, index) => ({ id: String(index + 2), label: `${index + 2} people` }))} value={inputs.occupants} onChange={v => update('occupants', v)} />
        {estimate && <FormCard><AppText tone="muted">Suggested per person</AppText><AppText variant="title" tone="brandDark">{displayPKR(estimate.perPersonPkr)}</AppText>
          <AppText>{inputs.distanceKm} km ÷ {inputs.efficiencyKmPerLitre} km/L × {displayPKR(Number(inputs.pricePerLitre))}/L = approximately {displayPKR(estimate.totalPkr)}.</AppText>
          <AppText>Shared by {inputs.occupants} people, including the driver.</AppText></FormCard>}
        {attempted && !!error && <AppText accessibilityRole="alert" tone="red">{error}</AppText>}
        <AppText tone="muted">Distance and fuel price are your estimates. You can edit the contribution before publishing. No automatic charge or in-app payment.</AppText>
      </Screen>
    </Modal></>;
}
export function FuelAssumptions({ estimate }: { estimate: FuelEstimate }) {
  return <FormCard><AppText variant="label">Fuel-share estimate</AppText><AppText>{estimate.inputs.distanceKm} km estimated · {estimate.inputs.efficiencyKmPerLitre} km/L · {displayPKR(Number(estimate.inputs.pricePerLitre))}/L</AppText>
    <AppText>{estimate.inputs.occupants} expected occupants, including driver · {displayPKR(estimate.perPersonPkr)} suggested per person</AppText></FormCard>;
}
