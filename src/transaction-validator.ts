import { Transaction, TransactionInput, UTXO } from './types';
import { UTXOPoolManager } from './utxo-pool';
import { verify } from './utils/crypto';
import {
  ValidationResult,
  ValidationError,
  VALIDATION_ERRORS,
  createValidationError
} from './errors';
import { kill } from 'process';

export class TransactionValidator {
  constructor(private utxoPool: UTXOPoolManager) { }

  /**
   * Validate a transaction
   * @param {Transaction} transaction - The transaction to validate
   * @returns {ValidationResult} The validation result
   */
  validateTransaction(transaction: Transaction): ValidationResult {
    const errors: ValidationError[] = [];

    // STUDENT ASSIGNMENT: Implement the validation logic above
    // Remove this line and implement the actual validation

    // throw new Error('Transaction validation not implemented - this is your assignment!');

    const utxos = new Set<UTXO>();

    let sumAmountInput = 0;
    let sumAmountOutput = 0;

    for (let i = 0; i < transaction.inputs.length; i++) {
      const input = transaction.inputs[i];
      const utxo = this.utxoPool.getUTXO(input.utxoId.txId, input.utxoId.outputIndex);

      if (!utxo) {
        errors.push({
          code: VALIDATION_ERRORS.UTXO_NOT_FOUND,
          message: `UTXO not found: ${input.utxoId.txId}:${input.utxoId.outputIndex}`,
        });

        continue;
      }

      if (utxos.has(utxo)) {
        errors.push({
          code: VALIDATION_ERRORS.DOUBLE_SPENDING,
          message: `UTXO already spent in this transaction: ${input.utxoId.txId}:${input.utxoId.outputIndex}`,
        });

        continue;
      }

      utxos.add(utxo);

      const transactionData = this.createTransactionDataForSigning_(transaction);
      const isValid = verify(transactionData, input.signature, input.owner);

      if (!isValid) {
        errors.push({
          code: VALIDATION_ERRORS.INVALID_SIGNATURE,
          message: `Invalid Transaction: ${input.owner} ${input.signature}`,
        });
      }

      const balance = this.utxoPool.getBalance(input.owner);

      sumAmountInput += balance;
    }

    for (let i = 0; i < transaction.outputs.length; i++) {
      const output = transaction.outputs[i];

      sumAmountOutput += output.amount;

      if (output.amount == 0) {
        errors.push({
          code: VALIDATION_ERRORS.ZERO_AMOUNT,
          message: `Invalid amount of output, zero`,
        });
      }
    }

    if (sumAmountOutput > sumAmountInput) {
      errors.push({
        code: VALIDATION_ERRORS.AMOUNT_MISMATCH,
        message: `Unbalance amount of transaction`,
      });
    }



    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Create a deterministic string representation of the transaction for signing
   * This excludes the signatures to prevent circular dependencies
   * @param {Transaction} transaction - The transaction to create a data for signing
   * @returns {string} The string representation of the transaction for signing
   */
  private createTransactionDataForSigning_(transaction: Transaction): string {
    const unsignedTx = {
      id: transaction.id,
      inputs: transaction.inputs.map(input => ({
        utxoId: input.utxoId,
        owner: input.owner
      })),
      outputs: transaction.outputs,
      timestamp: transaction.timestamp
    };

    return JSON.stringify(unsignedTx);
  }
}
