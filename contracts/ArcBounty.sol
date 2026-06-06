// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArcBounty {
    enum Status { Open, Claimed, Done, Cancelled }

    struct Bounty {
        address poster;
        string title;
        string description;
        uint256 reward;
        address claimer;
        Status status;
        uint256 createdAt;
    }

    Bounty[] public bounties;

    event BountyPosted(uint256 indexed id, address poster, string title, uint256 reward);
    event BountyClaimed(uint256 indexed id, address claimer);
    event BountyApproved(uint256 indexed id, address claimer, uint256 reward);
    event BountyCancelled(uint256 indexed id);

    function post(string calldata title, string calldata desc) external payable {
        require(msg.value > 0, "Reward required");
        bounties.push(Bounty(msg.sender, title, desc, msg.value, address(0), Status.Open, block.timestamp));
        emit BountyPosted(bounties.length - 1, msg.sender, title, msg.value);
    }

    function claim(uint256 id) external {
        Bounty storage b = bounties[id];
        require(b.status == Status.Open, "Not open");
        require(msg.sender != b.poster, "Poster cannot claim");
        b.claimer = msg.sender;
        b.status = Status.Claimed;
        emit BountyClaimed(id, msg.sender);
    }

    function approve(uint256 id) external {
        Bounty storage b = bounties[id];
        require(msg.sender == b.poster, "Not poster");
        require(b.status == Status.Claimed, "Not claimed");
        b.status = Status.Done;
        (bool ok,) = payable(b.claimer).call{value: b.reward}("");
        require(ok, "Transfer failed");
        emit BountyApproved(id, b.claimer, b.reward);
    }

    function cancel(uint256 id) external {
        Bounty storage b = bounties[id];
        require(msg.sender == b.poster, "Not poster");
        require(b.status == Status.Open, "Not open");
        b.status = Status.Cancelled;
        (bool ok,) = payable(b.poster).call{value: b.reward}("");
        require(ok, "Transfer failed");
        emit BountyCancelled(id);
    }

    function getBounty(uint256 id) external view returns (Bounty memory) { return bounties[id]; }
    function totalBounties() external view returns (uint256) { return bounties.length; }
}
