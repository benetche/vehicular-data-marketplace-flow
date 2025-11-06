const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("FileMarketplaceModule", (m) => {
  const fileMarketplace = m.contract("FileMarketplace");

  return { fileMarketplace };
});
