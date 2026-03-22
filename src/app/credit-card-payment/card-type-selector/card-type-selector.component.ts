import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CardType } from '../credit-card-payment.component';

/**
 * Standalone selector for credit card types — displayed as pill-style radio buttons.
 *
 * Communication with parent:
 * - @Input() cardTypes: the list of available card types (data flows DOWN from parent)
 * - @Input() selectedCardType: the currently selected card type (data flows DOWN)
 * - @Input() disabled: whether the radios are locked (data flows DOWN)
 * - @Output() cardTypeChange: emits the selected card type name (event flows UP to parent)
 */
@Component({
  selector: 'app-card-type-selector',
  templateUrl: './card-type-selector.component.html',
  styleUrls: ['./card-type-selector.component.scss'],
  standalone: false,
})
export class CardTypeSelectorComponent {
  /** All available card types to display as radio options */
  @Input() cardTypes: CardType[] = [];

  /** The currently selected card type (highlight state controlled by parent) */
  @Input() selectedCardType: CardType | null = null;

  /** Whether the radio buttons should be disabled (e.g. when card number is valid) */
  @Input() disabled: boolean = false;

  /** Emits the card type name when user selects a radio button */
  @Output() cardTypeChange = new EventEmitter<string>();

  onSelect(cardTypeName: string): void {
    if (!this.disabled) {
      this.cardTypeChange.emit(cardTypeName);
    }
  }
}
