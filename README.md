# FlagForge

Welcome to FlagForge!

## Prerequisites

1. Install Git ([Windows](https://git-scm.com/install/windows), [Mac](https://git-scm.com/install/mac), [Linux](https://git-scm.com/install/linux))
2. Install Docker ([Link](https://www.docker.com/get-started/))
3. Enable virtualization support in your BIOS (Reach out to IT Support Desk)

## Installation

To get started, make sure Docker is running, and then run this command from a command line:
```bash
git clone https://github.com/cb-mlittle/flagforge && cd flagforge && docker compose up --build -d
```

Once the build completes, visit [http://localhost:3000/](http://localhost:3000/) in your browser.

## Running

After installation, to run FlagForge after closing (or reboot), navigate to your Git checkout, make sure Docker is running, and then run this command from a command line:
```bash
docker compose up -d
```

Then, visit [http://localhost:3000/](http://localhost:3000/) in your browser.

## Updating

Navigate to your Git checkout, and run the following commands:
```bash
git pull
docker compose up --build -d
```

Then, visit [http://localhost:3000/](http://localhost:3000/) in your browser.
