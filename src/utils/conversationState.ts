import ConversationState, { ConversationAction } from '../models/ConversationState';
import User from '../models/User';

export const getConversationState = async (phoneNumber: string) => {
  let state = await ConversationState.findOne({ phoneNumber });

  if (!state) {
    // Create user if doesn't exist
    let user = await User.findOne({ phoneNumber });
    if (!user) {
      user = await User.create({ phoneNumber });
    }

    state = await ConversationState.create({
      phoneNumber,
      userId: user._id,
      data: {},
    });
  }

  return state;
};

export const updateConversationState = async (
  phoneNumber: string,
  action?: ConversationAction,
  data?: Record<string, any>
) => {
  const state = await getConversationState(phoneNumber);
  
  if (action !== undefined) {
    state.currentAction = action;
  }
  
  if (data) {
    state.data = { ...state.data, ...data };
  }
  
  await state.save();
  return state;
};

export const clearConversationState = async (phoneNumber: string) => {
  const state = await getConversationState(phoneNumber);
  state.currentAction = undefined;
  state.data = {};
  await state.save();
  return state;
};

