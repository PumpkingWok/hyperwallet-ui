export interface WalletMetadata {
  name: string;
  description: string;
  image: string;
}

export interface WalletInfo {
  tokenId: string;
  address: string; 
  owner: string;   
  metadata?: WalletMetadata;
}