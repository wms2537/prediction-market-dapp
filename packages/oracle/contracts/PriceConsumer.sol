// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

interface AggregatorV3Interface {
    function latestRoundData()
        external
        view
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        );
    function decimals() external view returns (uint8);
}

/// @title PriceConsumer - Reads Chainlink ETH/USD price feed
/// @notice Used for testing and verification. The Stylus contract reads Chainlink directly.
contract PriceConsumer {
    AggregatorV3Interface internal priceFeed;

    constructor(address _priceFeed) {
        priceFeed = AggregatorV3Interface(_priceFeed);
    }

    /// @notice Returns the latest price with staleness check
    function getLatestPrice() public view returns (int256 price, bool isStale) {
        (, price, , uint256 updatedAt, ) = priceFeed.latestRoundData();
        isStale = block.timestamp - updatedAt > 3600;
    }

    /// @notice Returns price scaled to 18 decimals
    function getScaledPrice() public view returns (uint256) {
        (, int256 price, , , ) = priceFeed.latestRoundData();
        uint8 decimals = priceFeed.decimals();
        return uint256(price) * 10 ** (18 - decimals);
    }
}
