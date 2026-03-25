# Solar Feasibility Dashboard

A modern solar analysis dashboard built to evaluate photovoltaic system performance from both technical and financial perspectives.

This project was designed to simulate a practical tool that could be used by a solar company or consultant to analyze energy generation, estimate savings, and understand long-term return on investment in a clear and structured way.

## Live Demo

https://kashpl.github.io/solar-investment-dashboard/

## Preview

![Solar Dashboard Preview](./preview.png)

## Features

- Monthly energy generation estimation based on system size and irradiation
- Monthly and annual savings calculation
- Payback period projection
- 5-year net profit analysis
- Real ROI calculation
- Base and optimistic scenario comparison
- Interactive 5-year savings projection chart
- Export dashboard as a PDF report
- Auto-save inputs using localStorage
- Dark and light theme support
- Responsive and dashboard-style interface

## Why I Built This

The goal of this project was to go beyond a simple calculator and create something that feels closer to a real business tool.

It combines technical solar assumptions with financial analysis, presenting the results in a way that is easy to understand and useful for decision-making.

This project also helped improve skills related to structuring data, handling projections over time, and designing more refined user interfaces.

## Tech Stack

- HTML5  
- CSS3  
- Vanilla JavaScript  
- Chart.js  
- html2canvas  
- jsPDF  

## How It Works

The dashboard uses a set of technical and financial inputs to simulate solar system performance over a five-year period.

It considers:
- system size  
- average irradiation  
- performance ratio  
- system losses  
- module degradation  
- energy tariff  
- annual tariff increase  
- maintenance cost  
- initial investment  

Based on these values, the application calculates:
- monthly energy generation  
- monthly and annual savings  
- cumulative net savings over time  
- payback period  
- 5-year net profit  
- real return on investment  

## Scenario Analysis

In addition to the base case, the dashboard also generates an optimistic scenario using slightly improved assumptions.

This provides a broader perspective and helps simulate how small improvements in performance or market conditions can impact the final results.

## Project Structure

```bash
solar-feasibility-dashboard/
├── index.html
├── style.css
├── script.js
├── preview.png
└── README.md
