export const calculateTotal = (items: number[]): number => {
    return items.reduce((sum, item) => sum + item, 0);
};

export const formatCurrency = (amount: number): string => {
    return `$${amount.toFixed(2)}`;
};

export class Calculator {
    add(a: number, b: number): number {
        return a + b;
    }

    subtract(a: number, b: number): number {
        return a - b;
    }
}

export default Calculator;
