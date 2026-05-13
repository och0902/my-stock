import asyncHandler from 'express-async-handler';
import Trader from '../models/trader.js';


// @desc    Get all traders for a logged-in user
// @route   GET /api/traders
// @access  Private
const getTraders = asyncHandler(async (req, res) => {
   const traders = await Trader.find({ user: req.user._id });
   res.status(200).json(traders);
});


// @desc    Create a new trader
// @route   POST /api/traders
// @access  Private
const createTrader = asyncHandler(async (req, res) => {
   const { name, description } = req.body;

   if (!name) {
      res.status(400);
      throw new Error('Please add a name for the trader');
   }

   const trader = await Trader.create({
      user: req.user._id,
      name,
      description,
   });

   res.status(201).json(trader);
});


// @desc    Get single trader by ID
// @route   GET /api/traders/:id
// @access  Private
const getTraderById = asyncHandler(async (req, res) => {
   const trader = await Trader.findById(req.params.id);

   if (!trader) {
      res.status(404);
      throw new Error('Trader not found');
   }

   // Make sure the logged-in user owns this trader
   if (trader.user.toString() !== req.user._id.toString()) { // req.user.id -> req.user._id.toString()
      res.status(401);
      throw new Error('Not authorized to access this trader');
   }

   res.status(200).json(trader);
});


// @desc    Update a trader
// @route   PUT /api/traders/:id
// @access  Private
const updateTrader = asyncHandler(async (req, res) => {
   const { name, description } = req.body;
   const trader = await Trader.findById(req.params.id);

   if (!trader) {
      res.status(404);
      throw new Error('Trader not found');
   }

   // Make sure the logged-in user owns this trader
   if (trader.user.toString() !== req.user._id.toString()) { // req.user.id -> req.user._id.toString()
      res.status(401);
      throw new Error('Not authorized to update this trader');
   }

   trader.name = name || trader.name;
   trader.description = description || trader.description;

   const updatedTrader = await trader.save();
   res.status(200).json(updatedTrader);
});


// @desc    Delete a trader
// @route   DELETE /api/traders/:id
// @access  Private
const deleteTrader = asyncHandler(async (req, res) => {
   const trader = await Trader.findById(req.params.id);

   if (!trader) {
      res.status(404);
      throw new Error('Trader not found');
   }

   // Make sure the logged-in user owns this trader
   if (trader.user.toString() !== req.user._id.toString()) { // req.user.id -> req.user._id.toString()
      res.status(401);
      throw new Error('Not authorized to delete this trader');
   }

   // 해당 trader에 속한 모든 주식 데이터도 삭제해야 함
   await trader.deleteOne();

   res.status(200).json({ message: 'Trader and associated stocks removed' });
});


export {
   getTraders, createTrader, getTraderById, updateTrader, deleteTrader,
};