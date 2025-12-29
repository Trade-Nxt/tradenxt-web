import { create } from 'zustand';

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: 'active' | 'inactive';
  branchId?: {
    branchName: string;
    branchCode: string;
  };
  createdAt: string;
  contactNo?: string;
  departmentName?: string;
  designation?: string;
  branchLocation?: string;
}

interface UserStore {
  users: User[];
  setUsers: (users: User[]) => void;
  addUser: (userData: {
    userName: string;
    contactNo: string;
    departmentName: string;
    designation: string;
    branchName: string;
    branchLocation: string;
  }) => void;
  updateUser: (userId: string, userData: Partial<User>) => void;
  deleteUser: (userId: string) => void;
  initializeUsers: () => void;
}

export const useUserStore = create<UserStore>((set, get) => ({
  users: [],
  
  setUsers: (users) => {
    console.log('UserStore: Setting users from API:', users);
    set({ users });
  },
  
  addUser: (userData) => {
    console.log('UserStore: Adding user with data:', userData);
    const nameParts = userData.userName.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    
    const newUser: User = {
      _id: Date.now().toString(),
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@company.com`,
      role: 'Branch User',
      status: 'active',
      branchId: {
        branchName: userData.branchName,
        branchCode: userData.branchName.substring(0, 3).toUpperCase() + '001'
      },
      createdAt: new Date().toISOString(),
      contactNo: userData.contactNo,
      departmentName: userData.departmentName,
      designation: userData.designation,
      branchLocation: userData.branchLocation
    };
    
    console.log('UserStore: Created new user object:', newUser);
    
    set((state) => {
      const newState = { users: [newUser, ...state.users] };
      console.log('UserStore: Updated users array:', newState.users);
      return newState;
    });
  },
  
  updateUser: (userId, userData) => {
    console.log('UserStore: Updating user', userId, 'with data:', userData);
    set((state) => {
      const updatedUsers = state.users.map(user => 
        user._id === userId ? { ...user, ...userData } : user
      );
      console.log('UserStore: Updated users array:', updatedUsers);
      return { users: updatedUsers };
    });
  },
  
  deleteUser: (userId) => {
    console.log('UserStore: Deleting user with ID:', userId);
    set((state) => {
      const filteredUsers = state.users.filter(user => user._id !== userId);
      console.log('UserStore: Users after deletion:', filteredUsers);
      return { users: filteredUsers };
    });
  },
  
  initializeUsers: () => {
    console.log('UserStore: Initializing users with mock data');
    const mockUsers: User[] = [
      {
        _id: '1',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@company.com',
        role: 'Branch User',
        status: 'active',
        branchId: { branchName: 'Mumbai Branch', branchCode: 'MUM001' },
        createdAt: '2024-01-15'
      },
      {
        _id: '2',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@company.com',
        role: 'Main Admin',
        status: 'active',
        createdAt: '2024-01-10'
      },
      {
        _id: '3',
        firstName: 'Mike',
        lastName: 'Johnson',
        email: 'mike.johnson@company.com',
        role: 'Branch User',
        status: 'inactive',
        branchId: { branchName: 'Delhi Branch', branchCode: 'DEL001' },
        createdAt: '2024-01-20'
      }
    ];
    
    console.log('UserStore: Setting mock users:', mockUsers);
    set({ users: mockUsers });
  }
}));