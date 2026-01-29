import { calculateTotal, formatCurrency, Calculator } from './utils';

export class ShoppingCart {
    private items: number[] = [];

    addItem(price: number) {
        this.items.push(price);
    }

    getTotal(): string {
        const total = calculateTotal(this.items);
        return formatCurrency(total);
    }
}

const calc = new Calculator();
console.log(calc.add(10, 20));
