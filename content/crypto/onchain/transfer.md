# 链上转账：选链、地址和 gas 费

链上转账要做对三件事：地址正确，链（网络）选对，钱包里留够这条链的 gas 费。第一次转账出问题的人，大多不是地址抄错了，而是选错了链，或者钱包里只有 USDT、没有付手续费的币。

## gas 费是什么

在区块链上转账或者调用合约，都要给网络付一笔手续费，叫 gas 费。它用来支付验证和打包交易的成本，也防止网络被垃圾交易刷爆；网络拥堵时，愿意多付手续费的交易会被优先处理。

最重要的一条规则：在哪条链上转账，就用那条链的原生币付 gas。

| 链 | 付 gas 用的币 |
| --- | --- |
| Ethereum | ETH |
| Arbitrum / Optimism / Base | ETH |
| BNB Smart Chain、opBNB | BNB |
| TRON | TRX |
| Solana | SOL |

所以转 USDT 的时候：走 TRON（USDT-TRC20），钱包里要留一点 TRX；走以太坊（USDT-ERC20），要留一点 ETH；走 Solana（USDT-SPL），要留一点 SOL。钱包里只有 USDT、没有 gas 币，这笔转账就发不出去。

从交易所提币时不用操心 gas，交易所会直接从提币数量里扣手续费。需要自己准备 gas 的，是从自己的钱包往外转的时候。

## 各条链大概要多少手续费

下面是日常转账的经验范围，网络拥堵时会上涨，实际以钱包或交易所显示的预估费用为准。

- Ethereum 主网：普通转账费用最高。转稳定币、和合约交互时波动也最明显，常见几美元到十几美元，拥堵时更高。
- TRON：转 USDT-TRC20 非常常用。gas 主要靠 TRX，账户里的带宽、能量等资源不足时会直接扣 TRX。常见几角到几元人民币，取决于账户资源状态。
- Solana：单笔费用非常低，通常是几千分之一美元的量级，几乎可以忽略。
- BNB Smart Chain：比以太坊主网便宜得多，常见几美分。
- Arbitrum / Optimism / Base：以太坊的二层网络，gas 用 ETH，但比主网便宜很多，普通转账常见几美分到一美元以内。拥堵时会上涨，但一般仍然低于主网。

## 怎么选链

- 只想便宜：Solana、TRON、BNB Smart Chain，或者以太坊二层网络。
- 要和以太坊生态兼容，比如去用某个 DeFi 协议：Ethereum、Arbitrum、Base。
- 在交易所之间转账：TRON、Ethereum、BNB Smart Chain 支持得最广。
- 归根结底，看接收方支持哪条链。接收方只支持 ERC20，你就只能走以太坊，即使它最贵。

## 转账前的检查

1. 确认接收方支持哪条链，转出时选同一条链。
2. 钱包里留够这条链的原生币作为 gas。
3. 看清预估手续费，以及接收方的最小充值金额。
4. 粘贴地址后核对首尾几位，防止剪贴板被篡改。
5. 第一次转大额之前，先转一小笔测试。

## 常见错误

- 地址对了，链选错了。比如交易所的充值地址只支持 TRC20，你却从以太坊转了过去。
- 钱包里只有稳定币，没有 gas 币，转账发不出去。
- 转账金额低于接收方的最小充值金额，迟迟不到账。

## 官方来源

- Ethereum Gas 说明：[https://ethereum.org/developers/docs/gas/](https://ethereum.org/developers/docs/gas/)
- Solana Fees 说明：[https://solana.com/docs/core/fees](https://solana.com/docs/core/fees)
- Solana 交易费用：[https://solana.com/learn/understanding-solana-transaction-fees](https://solana.com/learn/understanding-solana-transaction-fees)
- TRON 交易说明：[https://developers.tron.network/docs/tron-protocol-transaction](https://developers.tron.network/docs/tron-protocol-transaction)
- TRON 资源模型：[https://developers.tron.network/docs/resource-model](https://developers.tron.network/docs/resource-model)
- opBNB Gas and Fees：[https://docs.bnbchain.org/bnb-opbnb/core-concepts/gas-and-fees/](https://docs.bnbchain.org/bnb-opbnb/core-concepts/gas-and-fees/)
