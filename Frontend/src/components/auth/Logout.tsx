import React from 'react'
import { Button } from '../ui/button'
import { useAuthStore } from '@/stores/useAuthStore'

const Logout = () => {
    const {signOut} = useAuthStore();
    const handleLogout = async () =>{
        try {
            await signOut();
            window.location.replace("/signin")
        } catch (error) {
            console.error(error)
        }
    }
  return (
    <Button onClick={handleLogout}>
        logout
    </Button>
  )
}

export default Logout
