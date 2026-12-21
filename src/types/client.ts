export interface Client {
  id: string;
  name: string;
  /** Short code that sits in the middle of invoice numbers: TW9Y-STAY-118. */
  code: string;
  address: string;
  trn: string;
  createdAt: string;
  updatedAt: string;
}

/** The fields the portfolio manager can write for a client. */
export type ClientInput = {
  name: string;
  code: string;
  address: string;
  trn: string;
};
