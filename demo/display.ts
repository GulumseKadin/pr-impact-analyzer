import { formatCurrency } from './utils';

export class PriceDisplay {
    displayPrice(amount: number): void {
        const formatted = formatCurrency(amount);
        console.log(`Price: ${formatted}`);
    }
}
